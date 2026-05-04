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
    // Preserve the original quantity field name so the UI can use it correctly.
    // The model stores minQuantity (total units threshold); minParticipants is a
    // separate concept (number of people). We keep both, preferring the quantity field.
    minQuantity: tier.minQuantity ?? tier.minParticipants ?? 1,
    // Keep minParticipants as an alias for backward compat with any code that reads it
    minParticipants: tier.minQuantity ?? tier.minParticipants ?? 1,
    pricePerUnit: tier.pricePerUnit ?? tier.discountedPrice ?? tier.price ?? 0,
    tierNumber: tier.tierNumber ?? index + 1,
  }));
}

function normalizeGroupBuy(groupBuy) {
  if (!groupBuy || typeof groupBuy !== "object") return groupBuy;

  return {
    ...groupBuy,
    status: groupBuy.status === "active" ? "open" : groupBuy.status,
    // Participant count (number of people)
    currentParticipants:
      groupBuy.currentParticipants ??
      groupBuy.currentParticipantCount ??
      (Array.isArray(groupBuy.participants) ? groupBuy.participants.length : 0),
    // Total units ordered by all participants — the key for tier unlocking
    currentQuantity: groupBuy.currentQuantity ?? 0,
    // Server-computed active tier index (-1 = none unlocked)
    currentTierIndex: groupBuy.currentTierIndex ?? -1,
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
  if (!isValidObjectId(id)) return null;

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
 * Get group buys the authenticated customer has joined.
 *
 * The backend GET /api/group-buys/public now supports joined=true which
 * filters by participant customerId server-side. We then fetch individual
 * detail pages only for the (small) joined set to get myParticipation data.
 */
export async function getMyGroupBuys() {
  try {
    // Single query — backend filters to only this customer's joined group buys
    const { data: joinedData } = await api.get("/api/group-buys/public", {
      params: { joined: "true", limit: 50 },
    });
    const joinedList = Array.isArray(joinedData)
      ? joinedData
      : Array.isArray(joinedData?.groupBuys)
        ? joinedData.groupBuys
        : [];

    if (joinedList.length === 0) return [];

    // Fetch individual detail pages only for the joined set (typically 1–5 items)
    // to get myParticipation (quantity, unitPrice, etc.) which the list endpoint omits
    const details = await Promise.allSettled(
      joinedList.map((gb) =>
        api.get(`/api/group-buys/${gb._id}/public`).then((r) => r.data),
      ),
    );

    return details
      .filter((r) => r.status === "fulfilled" && r.value)
      .map((r) => {
        const normalized = normalizeGroupBuy(r.value?.groupBuy || r.value);
        return {
          ...normalized,
          hasJoined: true,
          myParticipation: r.value?.myParticipation ?? null,
        };
      });
  } catch {
    return [];
  }
}
