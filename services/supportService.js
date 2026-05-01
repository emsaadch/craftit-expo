import api from "./api";

function toArray(value) {
  return Array.isArray(value) ? value : [];
}

function normalizeCategory(category) {
  const value = String(category || "")
    .trim()
    .toLowerCase();
  const map = {
    "order issue": "order",
    order: "order",
    payment: "payment",
    account: "account",
    product: "product",
    "product quality": "product",
    technical: "technical",
    other: "other",
  };
  return map[value] || "other";
}

function normalizeMessage(message) {
  if (!message || typeof message !== "object") return message;
  return {
    ...message,
    _id: message._id || message.id,
    content: message.content || message.message || "",
  };
}

function normalizeTicket(ticket) {
  if (!ticket || typeof ticket !== "object") return ticket;
  return {
    ...ticket,
    _id: ticket._id || ticket.id,
  };
}

/**
 * Get all support tickets for the authenticated user.
 */
export async function getSupportTickets() {
  const { data } = await api.get("/api/support-tickets");
  const tickets = Array.isArray(data)
    ? data
    : Array.isArray(data?.tickets)
      ? data.tickets
      : [];
  return tickets.map(normalizeTicket);
}

/**
 * Create a new support ticket.
 * @param {Object} payload - { subject, description, category }
 */
export async function createSupportTicket(payload) {
  const requestBody = {
    subject: payload?.subject,
    category: normalizeCategory(payload?.category),
    message: payload?.description || payload?.message || "",
  };
  const { data } = await api.post("/api/support-tickets", requestBody);
  return normalizeTicket(data?.ticket || data);
}

/**
 * Get support ticket detail including message thread.
 */
export async function getSupportTicketById(id) {
  const { data } = await api.get(`/api/support-tickets/${id}`);
  const ticket = normalizeTicket(data?.ticket || data);
  const messages = toArray(data?.messages || ticket?.messages).map(
    normalizeMessage,
  );
  return {
    ...ticket,
    messages,
  };
}

/**
 * Reply to a support ticket.
 * @param {string} id - Ticket ID
 * @param {string} content - Reply message content
 */
export async function replySupportTicket(id, content) {
  const { data } = await api.post(`/api/support-tickets/${id}/messages`, {
    message: content,
  });
  return normalizeMessage(data?.message || data);
}
