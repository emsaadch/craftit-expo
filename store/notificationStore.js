import { create } from 'zustand';

/**
 * Notification store — tracks unread count for the tab badge.
 * Hydrated from GET /api/notifications response on focus.
 */
export const useNotificationStore = create((set) => ({
  unreadCount: 0,

  setUnreadCount: (count) => set({ unreadCount: count }),

  increment: () => set((state) => ({ unreadCount: state.unreadCount + 1 })),

  decrement: () =>
    set((state) => ({
      unreadCount: Math.max(0, state.unreadCount - 1),
    })),

  clearAll: () => set({ unreadCount: 0 }),
}));
