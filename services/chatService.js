import api from "./api";

function normalizeInboxThread(thread = {}) {
  const resolvedOrderId =
    thread.orderId ||
    thread.order?._id ||
    thread.order?.id ||
    thread.referenceId;
  const resolvedOrderNumber =
    thread.orderNumber || thread.order?.orderNumber || thread.orderNo;

  return {
    conversationId: thread.conversationId || thread._id || thread.id,
    order: {
      _id: resolvedOrderId,
      status: thread.orderStatus || thread.order?.status,
      orderNumber: resolvedOrderNumber,
    },
    manufacturer: {
      _id: thread.counterpart?.id || thread.manufacturer?._id,
      businessName:
        thread.counterpart?.name || thread.manufacturer?.businessName,
      profileImage:
        thread.counterpart?.profileImage || thread.manufacturer?.profileImage,
    },
    lastMessage: {
      content: thread.lastMessage?.text || thread.lastMessage?.content || "",
      createdAt: thread.lastMessage?.sentAt || thread.lastMessage?.createdAt,
      senderId: thread.lastMessage?.senderId,
    },
    unreadCount: Number(thread.unreadCount || 0),
  };
}

function normalizeChatMessage(message = {}) {
  return {
    ...message,
    content: message.content || message.message || "",
  };
}

/**
 * Get all chat conversations (inbox) for the authenticated user.
 * Returns array with lastMessage, unreadCount, order info, manufacturer info.
 */
export async function getChatInbox() {
  const { data } = await api.get("/api/chat/inbox");
  const raw = Array.isArray(data)
    ? data
    : Array.isArray(data?.threads)
      ? data.threads
      : [];

  return raw
    .map(normalizeInboxThread)
    .filter((t) => t.lastMessage?.content?.trim());
}

/**
 * Get message thread for a specific order.
 * Returns { messages, order: { title, status } }
 */
export async function getChatThread(orderId) {
  const { data } = await api.get(`/api/chat/${orderId}`);
  const messages = Array.isArray(data?.messages)
    ? data.messages.map(normalizeChatMessage)
    : [];

  return {
    ...data,
    messages,
    order: data?.order || {
      _id: orderId,
      status: data?.orderStatus,
      title: data?.productName || "Order Chat",
    },
  };
}

/**
 * Send a message in an order chat thread.
 * @param {string} orderId
 * @param {string} content
 */
export async function sendMessage(orderId, content) {
  const { data } = await api.post(`/api/chat/${orderId}`, { message: content });
  return {
    ...data,
    message: normalizeChatMessage(data?.message),
  };
}

/**
 * Mark all messages in a thread as read.
 */
export async function markThreadRead(orderId) {
  const { data } = await api.patch(`/api/chat/${orderId}/read`);
  return data;
}

/**
 * Get the SSE stream URL for a chat thread (used by useSSE hook).
 * @param {string} orderId
 * @returns {string} Full URL for SSE connection
 */
export function getChatStreamUrl(orderId) {
  const base = process.env.EXPO_PUBLIC_API_URL || "http://localhost:3000";
  return `${base}/api/chat/${orderId}/stream`;
}

/**
 * Get the SSE stream URL for auth/session events.
 * @returns {string} Full URL for SSE connection
 */
export function getAuthEventsUrl() {
  const base = process.env.EXPO_PUBLIC_API_URL || "http://localhost:3000";
  return `${base}/api/auth/events`;
}
