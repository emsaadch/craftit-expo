import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';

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
   * Called after successful login or session hydration.
   * Stores tokens in SecureStore AND in Zustand memory.
   */
  login: async (user, accessToken, refreshToken) => {
    await SecureStore.setItemAsync('accessToken', accessToken);
    await SecureStore.setItemAsync('refreshToken', refreshToken);
    set({ user, accessToken, refreshToken, isAuthenticated: true, isHydrated: true });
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
    await SecureStore.deleteItemAsync('accessToken').catch(() => {});
    await SecureStore.deleteItemAsync('refreshToken').catch(() => {});
    set({ user: null, accessToken: null, refreshToken: null, isAuthenticated: false });
  },

  /**
   * Called on app launch to hydrate from SecureStore.
   * Returns true if tokens were found.
   */
  hydrate: async () => {
    const accessToken = await SecureStore.getItemAsync('accessToken');
    const refreshToken = await SecureStore.getItemAsync('refreshToken');
    if (accessToken && refreshToken) {
      set({ accessToken, refreshToken, isHydrated: true });
      return true;
    }
    set({ isHydrated: true });
    return false;
  },
}));
