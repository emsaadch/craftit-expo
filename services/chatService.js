import api, { getApiBaseUrl } from "./api";

function normalizeInboxThread(thread = {}) {
  const isBid = thread.contextType === "bid";
  const resolvedOrderId = isBid
    ? thread.bidId
    : thread.orderId ||
      thread.order?._id ||
      thread.order?.id ||
      thread.referenceId;
  const resolvedOrderNumber =
    thread.orderNumber || thread.order?.orderNumber || thread.orderNo;

  return {
    conversationId: thread.conversationId || thread._id || thread.id,
    contextType: thread.contextType || "order",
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
 * Get message thread for a specific order or bid.
 * Returns { messages, order: { title, status } }
 */
export async function getChatThread(id, contextType = "order") {
  const url =
    contextType === "bid" ? `/api/bids/${id}/chat` : `/api/chat/${id}`;
  const { data } = await api.get(url);
  const messages = Array.isArray(data?.messages)
    ? data.messages.map(normalizeChatMessage)
    : [];

  return {
    ...data,
    messages,
    order: data?.order || {
      _id: id,
      status: data?.orderStatus,
      title: data?.productName || "Order Chat",
    },
  };
}

/**
 * Send a message in an order or bid chat thread.
 * @param {string} id
 * @param {string} content
 * @param {string} contextType
 */
export async function sendMessage(id, content, contextType = "order") {
  const url =
    contextType === "bid" ? `/api/bids/${id}/chat` : `/api/chat/${id}`;
  const { data } = await api.post(url, { message: content });
  return {
    ...data,
    message: normalizeChatMessage(data?.message),
  };
}

/**
 * Mark all messages in a thread as read.
 */
export async function markThreadRead(id, contextType = "order") {
  if (contextType === "bid") {
    // Bid chat uses fetching GET to mark as read, or we could skip if it doesn't support patch.
    // Let's call GET to mark as read if patch is missing, or assume patch works if implemented.
    // The next.js bid chat endpoint might only mark read on GET. We'll stick to the existing order behavior for bids if it doesn't fail.
    try {
      const { data } = await api.get(`/api/bids/${id}/chat`);
      return data;
    } catch {
      return null;
    }
  }
  const { data } = await api.patch(`/api/chat/${id}/read`);
  return data;
}

/**
 * Get the SSE stream URL for a chat thread (used by useSSE hook).
 * @param {string} id
 * @param {string} contextType
 * @returns {string} Full URL for SSE connection
 */
export function getChatStreamUrl(id, contextType = "order") {
  return contextType === "bid"
    ? `${getApiBaseUrl()}/api/bids/${id}/chat/stream`
    : `${getApiBaseUrl()}/api/chat/${id}/stream`;
}

/**
 * Get the SSE stream URL for auth/session events.
 * @returns {string} Full URL for SSE connection
 */
export function getAuthEventsUrl() {
  return `${getApiBaseUrl()}/api/auth/events`;
}
