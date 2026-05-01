import api from "./api";

function normalizeManufacturer(manufacturer) {
  if (!manufacturer || typeof manufacturer !== "object") return manufacturer;

  return {
    ...manufacturer,
    _id: manufacturer._id || manufacturer.id,
    businessName:
      manufacturer.businessName || manufacturer.name || "Manufacturer",
    profileImage:
      manufacturer.profileImage ||
      manufacturer.businessLogo ||
      manufacturer.logo ||
      null,
    description:
      manufacturer.description || manufacturer.businessDescription || "",
    capabilities:
      manufacturer.capabilities || manufacturer.manufacturingCapabilities || [],
    location: manufacturer.location || manufacturer.businessAddress || {},
    completedOrders:
      manufacturer.completedOrders ?? manufacturer.stats?.completedOrders ?? 0,
    averageRating:
      manufacturer.averageRating ?? manufacturer.stats?.averageRating ?? null,
    responseTime: manufacturer.responseTime ?? "< 24h",
  };
}

/**
 * Get public list of manufacturers.
 * @param {Object} params - { search, capability, page, limit }
 */
export async function getPublicManufacturers(params = {}) {
  const { data } = await api.get("/api/manufacturers/public", { params });
  const manufacturers = Array.isArray(data)
    ? data
    : Array.isArray(data?.manufacturers)
      ? data.manufacturers
      : [];
  return {
    manufacturers: manufacturers.map(normalizeManufacturer),
    pagination: data?.pagination || null,
  };
}

/**
 * Get a manufacturer's public profile.
 */
export async function getManufacturerById(id) {
  const { data } = await api.get(`/api/manufacturers/${id}`);
  return normalizeManufacturer(data?.manufacturer || data);
}
