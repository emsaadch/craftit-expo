import api from "./api";

function isValidObjectId(id) {
  return typeof id === "string" && /^[a-fA-F0-9]{24}$/.test(id);
}

function toArray(value) {
  return Array.isArray(value) ? value : [];
}

function normalizeRFQ(rfq) {
  if (!rfq || typeof rfq !== "object") return rfq;
  const co = rfq.customOrderId || {};
  return {
    ...rfq,
    _id: rfq._id || rfq.id,
    title: co.title || rfq.title || "Untitled RFQ",
    description: co.description || rfq.description || "",
    quantity: co.quantity || rfq.quantity || null,
    materialPreferences: co.materialPreferences || [],
    colorSpecifications: co.colorSpecifications || [],
    deadline: co.deadline || null,
    budget: co.budget || null,
    specialRequirements: co.specialRequirements || "",
    rfqNumber: rfq.rfqNumber || rfq._id?.slice(0, 8)?.toUpperCase() || "—",
    bidsCount: rfq.bidsCount ?? 0,
    status: rfq.status || "active",
    endDate: rfq.endDate || null,
    startDate: rfq.startDate || null,
  };
}

function normalizeBid(bid) {
  if (!bid || typeof bid !== "object") return bid;
  const mfr = bid.manufacturerId || {};
  return {
    ...bid,
    _id: bid._id || bid.id,
    manufacturerName: mfr.businessName || mfr.name || "Manufacturer",
    manufacturerRating: mfr.stats?.averageRating ?? null,
    manufacturerVerified: mfr.verificationStatus === "verified",
    manufacturerLogo: mfr.businessLogo || mfr.profileImage || null,
    amount: bid.amount ?? 0,
    timeline: bid.timeline ?? null, // days
    status: bid.status || "pending",
    submittedAt: bid.submittedAt || bid.createdAt || null,
    paymentTerms: bid.paymentTerms || "",
    warrantyInfo: bid.warrantyInfo || "",
    materialsDescription: bid.materialsDescription || "",
    processDescription: bid.processDescription || "",
    score: bid.ranking?.overallScore ?? null,
  };
}

/**
 * GET /api/custom-orders → list customer's RFQs (via rfqId linkage).
 * The backend GET /api/rfqs isn't listed but the RFQ model has customerId.
 * We use the custom-orders endpoint to find submitted ones that have rfqId,
 * then enrich each with the RFQ via /api/rfqs/[id].
 *
 * Actually the simpler approach: fetch custom-orders with status=rfq_created|submitted,
 * and for each that has rfqId, we already have rfqNumber from the RFQ endpoint.
 * But to avoid N+1, we call GET /api/rfqs directly (the API route exists and filters
 * by customerId via session).
 */
export async function getMyRFQs() {
  // GET /api/rfqs — returns customer's own RFQs (auth-gated by session)
  const { data } = await api.get("/api/rfqs");
  const rfqs = Array.isArray(data)
    ? data
    : Array.isArray(data?.rfqs)
      ? data.rfqs
      : [];
  return rfqs.map(normalizeRFQ);
}

/**
 * GET /api/rfqs/[id] — full RFQ detail with bids.
 */
export async function getRFQById(id) {
  if (!isValidObjectId(id)) return null;
  const { data } = await api.get(`/api/rfqs/${id}`);
  const rfq = normalizeRFQ(data?.rfq || data);
  const bids = toArray(data?.bids).map(normalizeBid);
  return { rfq, bids };
}

/**
 * GET /api/rfqs/[id]/bids — bids list from bid comparison service.
 */
export async function getRFQBids(rfqId) {
  if (!isValidObjectId(rfqId)) return [];
  const { data } = await api.get(`/api/rfqs/${rfqId}/bids`);
  return toArray(data?.bids).map(normalizeBid);
}

/**
 * GET /api/bids/[id] — single bid detail.
 */
export async function getBidById(id) {
  if (!isValidObjectId(id)) return null;
  const { data } = await api.get(`/api/bids/${id}`);
  return normalizeBid(data?.bid || data);
}
