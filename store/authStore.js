import { create } from "zustand";
import * as SecureStore from "expo-secure-store";

/**
 * Auth store — manages user session, tokens.
 * Tokens are persisted in SecureStore (not Zustand persist).
 * On app launch, the root layout reads SecureStore and hydrates this store.
 */
export const useAuthStore = create((set, get) => ({
  user: null,
  accessToken: null,
  refreshToken: null,
  isAuthenticated: false,
  isHydrated: false,
  /**
   * isVerifying — true while getMe() is in flight after tokens are found in
   * SecureStore. The login screen watches this to show only the logo/tagline
   * (no form) during verification, preventing a flash of the sign-in UI.
   */
  isVerifying: false,

  /**
   * Called after successful login or session hydration.
   * Stores tokens in SecureStore AND in Zustand memory.
   */
  login: async (user, accessToken, refreshToken) => {
    await SecureStore.setItemAsync("accessToken", accessToken);
    await SecureStore.setItemAsync("refreshToken", refreshToken);
    set({
      user,
      accessToken,
      refreshToken,
      isAuthenticated: true,
      isHydrated: true,
      isVerifying: false,
    });
  },

  /**
   * Update tokens only (called during silent refresh).
   */
  setTokens: (accessToken, refreshToken) => {
    set({ accessToken, refreshToken });
  },

  /**
   * Update user object (after profile edit).
   */
  setUser: (user) => {
    set({ user });
  },

  /**
   * Called on logout — clears SecureStore and resets state.
   */
  logout: async () => {
    await SecureStore.deleteItemAsync("accessToken").catch(() => {});
    await SecureStore.deleteItemAsync("refreshToken").catch(() => {});
    set({
      user: null,
      accessToken: null,
      refreshToken: null,
      isAuthenticated: false,
      isVerifying: false,
    });
  },

  /**
   * Called on app launch to hydrate from SecureStore.
   * Returns true if tokens were found (meaning we should attempt getMe()).
   */
  hydrate: async () => {
    const accessToken = await SecureStore.getItemAsync("accessToken");
    const refreshToken = await SecureStore.getItemAsync("refreshToken");
    if (accessToken && refreshToken) {
      set({ accessToken, refreshToken, isHydrated: true });
      return true;
    }
    set({ isHydrated: true });
    return false;
  },

  /**
   * Set verifying state — used by root layout around getMe() call.
   */
  setVerifying: (val) => set({ isVerifying: val }),
}));
