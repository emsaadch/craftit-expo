import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
} from "../services/notificationService";
import { useNotificationStore } from "../store/notificationStore";
import { useAuthStore } from "../store/authStore";
import { queryKeys } from "../constants/queryKeys";

/**
 * Notifications list with auto-sync of unread count to store.
 */
export function useNotifications(params = { limit: 50 }) {
  const setUnreadCount = useNotificationStore((s) => s.setUnreadCount);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  return useQuery({
    queryKey: queryKeys.notifications.all(),
    queryFn: async () => {
      const data = await getNotifications(params);
      // Sync unread count to global store for tab badge
      setUnreadCount(data.unreadCount || 0);
      return data;
    },
    enabled: isAuthenticated,
    staleTime: 30 * 1000,
  });
}

/**
 * Mark a single notification as read (optimistic).
 */
export function useMarkNotificationRead() {
  const queryClient = useQueryClient();
  const decrement = useNotificationStore((s) => s.decrement);

  return useMutation({
    mutationFn: markNotificationRead,
    onMutate: async (id) => {
      // Optimistically mark as read in cache
      queryClient.setQueryData(queryKeys.notifications.all(), (old) => {
        if (!old) return old;
        const updated = {
          ...old,
          notifications: old.notifications.map((n) =>
            n._id === id ? { ...n, read: true } : n,
          ),
        };
        return updated;
      });
      decrement();
    },
    onSettled: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.notifications.all(),
      });
    },
  });
}

/**
 * Mark all notifications as read (optimistic).
 */
export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient();
  const clearAll = useNotificationStore((s) => s.clearAll);

  return useMutation({
    mutationFn: markAllNotificationsRead,
    onMutate: () => {
      queryClient.setQueryData(queryKeys.notifications.all(), (old) => {
        if (!old) return old;
        return {
          ...old,
          notifications: old.notifications.map((n) => ({ ...n, read: true })),
          unreadCount: 0,
        };
      });
      clearAll();
    },
    onSettled: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.notifications.all(),
      });
    },
  });
}
