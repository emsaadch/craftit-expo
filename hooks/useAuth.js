import { useAuthStore } from '../store/authStore';

/**
 * Convenience hook for accessing auth state.
 * Also provides typed selectors so components don't over-subscribe.
 */
export function useAuth() {
  const user = useAuthStore((s) => s.user);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isHydrated = useAuthStore((s) => s.isHydrated);
  const login = useAuthStore((s) => s.login);
  const logout = useAuthStore((s) => s.logout);
  const setUser = useAuthStore((s) => s.setUser);

  return { user, isAuthenticated, isHydrated, login, logout, setUser };
}
