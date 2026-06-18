import axios from "axios";
import * as SecureStore from "expo-secure-store";

export function getApiBaseUrl() {
  const configured =
    process.env.EXPO_PUBLIC_API_URL || "http://localhost:3000";
  return configured.replace(/\/api\/?$/, "").replace(/\/+$/, "");
}

export const BASE_URL = getApiBaseUrl();

// ─────────────────────────────────────────
//  Axios instance
// ─────────────────────────────────────────
const api = axios.create({
  baseURL: BASE_URL,
  headers: { "Content-Type": "application/json" },
  timeout: 15000,
});

// ─────────────────────────────────────────
//  Token refresh queue (for concurrent 401s)
// ─────────────────────────────────────────
let isRefreshing = false;
let failedQueue = [];

function processQueue(error, token = null) {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
}

// ─────────────────────────────────────────
//  REQUEST INTERCEPTOR — attach Bearer token
// ─────────────────────────────────────────
api.interceptors.request.use(
  async (config) => {
    const requestUrl = String(config.url || "");
    const isAuthEndpointRequest =
      /\/api\/mobile\/auth\/(login|refresh|logout)$/.test(requestUrl);

    if (isAuthEndpointRequest) {
      if (config.headers?.Authorization) {
        delete config.headers.Authorization;
      }
      return config;
    }

    const token = await SecureStore.getItemAsync("accessToken");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

// ─────────────────────────────────────────
//  RESPONSE INTERCEPTOR — silent token refresh on 401
// ─────────────────────────────────────────
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config || {};
    const requestUrl = String(originalRequest.url || "");

    // Don't attempt silent refresh for auth endpoints that can legitimately return 401.
    const isAuthEndpointRequest =
      /\/api\/mobile\/auth\/(login|refresh|logout)$/.test(requestUrl);
    if (isAuthEndpointRequest) {
      return Promise.reject(error);
    }

    // Only handle 401 and avoid infinite loops
    if (error.response?.status !== 401 || originalRequest._retry) {
      return Promise.reject(error);
    }

    // If already refreshing — queue this request
    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        failedQueue.push({ resolve, reject });
      })
        .then((token) => {
          originalRequest.headers.Authorization = `Bearer ${token}`;
          return api(originalRequest);
        })
        .catch((err) => Promise.reject(err));
    }

    originalRequest._retry = true;
    isRefreshing = true;

    try {
      const refreshToken = await SecureStore.getItemAsync("refreshToken");
      if (!refreshToken) {
        // Preserve the original 401 response when no refresh path exists.
        return Promise.reject(error);
      }

      // Use raw axios (not the intercepted instance) to avoid loop
      const { data } = await axios.post(`${BASE_URL}/api/mobile/auth/refresh`, {
        refreshToken,
      });

      const tokenSource = data.tokens || data;
      const nextAccessToken = tokenSource.accessToken;
      const nextRefreshToken = tokenSource.refreshToken;

      if (!nextAccessToken || !nextRefreshToken) {
        throw new Error("Invalid refresh response payload");
      }

      await SecureStore.setItemAsync("accessToken", nextAccessToken);
      await SecureStore.setItemAsync("refreshToken", nextRefreshToken);

      // Update Zustand store with new tokens (lazy import to avoid circular dep)
      const { useAuthStore } = await import("../store/authStore");
      useAuthStore.getState().setTokens(nextAccessToken, nextRefreshToken);

      processQueue(null, nextAccessToken);

      originalRequest.headers.Authorization = `Bearer ${nextAccessToken}`;
      return api(originalRequest);
    } catch (refreshError) {
      processQueue(refreshError, null);

      // Clear tokens and force logout
      await SecureStore.deleteItemAsync("accessToken");
      await SecureStore.deleteItemAsync("refreshToken");

      const { useAuthStore } = await import("../store/authStore");
      useAuthStore.getState().logout();

      // Navigate to login (router is lazily imported to avoid circular deps)
      try {
        const { router } = await import("expo-router");
        router.replace("/(auth)/login");
      } catch (_) {}

      return Promise.reject(refreshError);
    } finally {
      isRefreshing = false;
    }
  },
);

export default api;
