import api from "./api";

function toArray(value) {
  return Array.isArray(value) ? value : [];
}

function normalizeNotification(notification) {
  if (!notification || typeof notification !== "object") return notification;
  return {
    ...notification,
    _id: notification._id || notification.id,
    read: notification.read ?? notification.isRead ?? false,
    body: notification.body || notification.message || "",
    referenceId: notification.referenceId || notification.relatedId || null,
  };
}

/**
 * Get notifications for the authenticated user.
 * @param {Object} params - { page, limit, unreadOnly }
 */
export async function getNotifications(params = {}) {
  const requestParams = { ...params };
  if (
    requestParams.unreadOnly !== undefined &&
    requestParams.unread === undefined
  ) {
    requestParams.unread = requestParams.unreadOnly;
    delete requestParams.unreadOnly;
  }

  const { data } = await api.get("/api/notifications", {
    params: requestParams,
  });
  return {
    notifications: toArray(data?.notifications).map(normalizeNotification),
    unreadCount: data?.unreadCount ?? 0,
    pagination: data?.pagination || null,
  };
}

/**
 * Mark a single notification as read.
 */
export async function markNotificationRead(id) {
  const { data } = await api.patch(`/api/notifications/${id}/read`);
  return data;
}

/**
 * Mark all notifications as read.
 */
export async function markAllNotificationsRead() {
  const { data } = await api.patch("/api/notifications/read-all");
  return data;
}
