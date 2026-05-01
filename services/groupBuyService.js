import api from "./api";

function isValidObjectId(id) {
  return typeof id === "string" && /^[a-fA-F0-9]{24}$/.test(id);
}

function toArray(value) {
  return Array.isArray(value) ? value : [];
}

function normalizeTiers(tiers = []) {
  return toArray(tiers).map((tier, index) => ({
    ...tier,
    minParticipants: tier.minParticipants ?? tier.minQuantity ?? 1,
    pricePerUnit: tier.pricePerUnit ?? tier.discountedPrice ?? tier.price ?? 0,
    tierNumber: tier.tierNumber ?? index + 1,
  }));
}

function normalizeGroupBuy(groupBuy) {
  if (!groupBuy || typeof groupBuy !== "object") return groupBuy;

  return {
    ...groupBuy,
    status: groupBuy.status === "active" ? "open" : groupBuy.status,
    currentParticipants:
      groupBuy.currentParticipants ??
      groupBuy.currentParticipantCount ??
      (Array.isArray(groupBuy.participants) ? groupBuy.participants.length : 0),
    targetParticipants:
      groupBuy.targetParticipants ??
      groupBuy.maxParticipants ??
      groupBuy.minParticipants ??
      1,
    tiers: normalizeTiers(groupBuy.tiers),
    manufacturer:
      groupBuy.manufacturer ||
      (groupBuy.manufacturerId
        ? {
            ...groupBuy.manufacturerId,
            _id: groupBuy.manufacturerId._id || groupBuy.manufacturerId.id,
            businessName:
              groupBuy.manufacturerId.businessName ||
              groupBuy.manufacturerId.name ||
              "Manufacturer",
          }
        : null),
  };
}

/**
 * Get public group buy listings.
 * @param {Object} params - { page, limit }
 */
export async function getPublicGroupBuys(params = {}) {
  const { data } = await api.get("/api/group-buys/public", { params });
  const groupBuys = Array.isArray(data)
    ? data
    : Array.isArray(data?.groupBuys)
      ? data.groupBuys
      : [];
  return groupBuys.map(normalizeGroupBuy);
}

/**
 * Get public group buy listings with pagination metadata.
 * @param {Object} params - { page, limit, search, category, sort }
 */
export async function getPublicGroupBuysPage(params = {}) {
  const { data } = await api.get("/api/group-buys/public", { params });
  const groupBuys = Array.isArray(data)
    ? data
    : Array.isArray(data?.groupBuys)
      ? data.groupBuys
      : [];

  const pagination = data?.pagination || {};
  const page = pagination.page ?? params.page ?? 1;
  const totalPages = pagination.pages ?? 1;

  return {
    groupBuys: groupBuys.map(normalizeGroupBuy),
    page,
    totalPages,
    pagination,
  };
}

/**
 * Get a single group buy's public detail.
 */
export async function getGroupBuyById(id) {
  if (!isValidObjectId(id)) {
    return null;
  }

  const { data } = await api.get(`/api/group-buys/${id}/public`);
  const normalized = normalizeGroupBuy(data?.groupBuy || data);
  return {
    ...normalized,
    hasJoined: data?.hasJoined ?? normalized?.hasJoined ?? false,
    myParticipation:
      data?.myParticipation ?? normalized?.myParticipation ?? null,
  };
}

/**
 * Join a group buy.
 * @param {string} id - Group buy ID
 * @param {Object} payload - { quantity, paymentIntentId? }
 */
export async function joinGroupBuy(id, payload = {}) {
  const { data } = await api.post(`/api/group-buys/${id}/join`, payload);
  return data;
}

/**
 * Leave / cancel participation in a group buy.
 */
export async function leaveGroupBuy(id) {
  const { data } = await api.delete(`/api/group-buys/${id}/join`);
  return data;
}
