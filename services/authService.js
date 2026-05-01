import api from "./api";

function normalizeAuthTokens(data = {}) {
  const tokenSource = data.tokens || data;
  return {
    accessToken: tokenSource.accessToken,
    refreshToken: tokenSource.refreshToken,
  };
}

/**
 * Login with email and password.
 * Returns { accessToken, refreshToken, user }
 */
export async function login(email, password) {
  const { data } = await api.post("/api/mobile/auth/login", {
    email,
    password,
  });
  const { accessToken, refreshToken } = normalizeAuthTokens(data);
  return {
    user: data.user,
    accessToken,
    refreshToken,
    tokenType: data.tokens?.tokenType,
    accessTokenExpiresIn: data.tokens?.accessTokenExpiresIn,
    refreshTokenExpiresAt: data.tokens?.refreshTokenExpiresAt,
  };
}

/**
 * Refresh access token using refresh token.
 * Returns { accessToken, refreshToken }
 */
export async function refreshTokens(refreshToken) {
  const { data } = await api.post("/api/mobile/auth/refresh", { refreshToken });
  const normalized = normalizeAuthTokens(data);
  return {
    user: data.user,
    ...normalized,
    tokenType: data.tokens?.tokenType,
    accessTokenExpiresIn: data.tokens?.accessTokenExpiresIn,
    refreshTokenExpiresAt: data.tokens?.refreshTokenExpiresAt,
  };
}

/**
 * Logout — revokes refresh token server-side.
 */
export async function logout(refreshToken) {
  await api.post("/api/mobile/auth/logout", { refreshToken });
}

/**
 * Get current authenticated user from Bearer token.
 * Returns { user }
 */
export async function getMe() {
  const { data } = await api.get("/api/mobile/auth/me");
  return data.user;
}

/**
 * Register a new customer account.
 * Returns { user }
 */
export async function registerCustomer({
  name,
  email,
  password,
  phone,
  city,
  country,
}) {
  const { data } = await api.post("/api/auth/register/customer", {
    name,
    email,
    password,
    ...(phone && { phone }),
    ...(city && { city }),
    ...(country && { country }),
  });
  return data;
}

/**
 * Change password for currently authenticated user.
 */
export async function changePassword(currentPassword, newPassword) {
  const { data } = await api.post("/api/auth/change-password", {
    currentPassword,
    newPassword,
  });
  return data;
}

/**
 * Request a password reset email.
 */
export async function forgotPassword(email) {
  const { data } = await api.post("/api/auth/forgot-password", { email });
  return data;
}

/**
 * Reset password with token from email.
 */
export async function resetPassword(token, newPassword) {
  const { data } = await api.post("/api/auth/reset-password", {
    token,
    newPassword,
  });
  return data;
}
