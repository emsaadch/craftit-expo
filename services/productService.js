import api from "./api";

function normalizeImageUrl(image) {
  if (!image) return null;
  if (typeof image === "string") return image;
  return image.url || image.uri || null;
}

function normalizeManufacturer(product = {}) {
  const source = product.manufacturer || product.manufacturerId;
  if (!source) return null;

  return {
    ...source,
    _id: source._id || source.id,
    businessName: source.businessName || source.name,
    profileImage: source.profileImage || source.businessLogo,
  };
}

function normalizeProduct(product = {}) {
  const images = Array.isArray(product.images)
    ? product.images.map(normalizeImageUrl).filter(Boolean)
    : [];

  return {
    ...product,
    images,
    imageUrl: product.imageUrl || images[0] || null,
    manufacturer: normalizeManufacturer(product),
    pricePerUnit: product.pricePerUnit ?? product.price ?? 0,
    minimumOrderQuantity: product.minimumOrderQuantity ?? product.moq ?? null,
    model3dUrl: product.model3dUrl || product.model3D?.url || null,
  };
}

function normalizeQaEntry(entry = {}) {
  return {
    ...entry,
    answer: entry.answer?.text || entry.answer || null,
  };
}

/**
 * Fetch public product list with optional filters.
 * @param {Object} params - { search, category, minPrice, maxPrice, minMOQ, page, limit, manufacturerId }
 */
export async function getPublicProducts(params = {}) {
  const requestParams = { ...params };
  if (requestParams.minMOQ !== undefined && requestParams.minMoq === undefined) {
    requestParams.minMoq = requestParams.minMOQ;
    delete requestParams.minMOQ;
  }
  if (requestParams.maxMOQ !== undefined && requestParams.maxMoq === undefined) {
    requestParams.maxMoq = requestParams.maxMOQ;
    delete requestParams.maxMOQ;
  }

  const { data } = await api.get("/api/products/public", {
    params: requestParams,
  });
  const products = Array.isArray(data?.products)
    ? data.products.map(normalizeProduct)
    : [];

  return {
    ...data,
    products,
    page: data?.page ?? data?.pagination?.page,
    totalPages: data?.totalPages ?? data?.pagination?.pages,
  };
}

/**
 * Fetch single product public detail.
 */
export async function getProductById(id) {
  const { data } = await api.get(`/api/products/${id}/public`);
  const product = data?.product || data;
  return normalizeProduct(product);
}

/**
 * Fire-and-forget view tracking — call without await in components.
 */
export function trackProductView(id) {
  api.post(`/api/products/${id}/view`).catch(() => {});
}

/**
 * Get personalized suggested products.
 */
export async function getSuggestedProducts() {
  const { data } = await api.get("/api/products/suggested");
  if (Array.isArray(data)) return data.map(normalizeProduct);
  if (Array.isArray(data?.products)) return data.products.map(normalizeProduct);
  return [];
}

/**
 * Get recently viewed products.
 */
export async function getRecentlyViewed() {
  const { data } = await api.get("/api/products/recently-viewed");
  if (Array.isArray(data)) return data.map(normalizeProduct);
  if (Array.isArray(data?.products)) return data.products.map(normalizeProduct);
  return [];
}

/**
 * Get related products for a given product ID.
 */
export async function getRelatedProducts(id) {
  const { data } = await api.get(`/api/products/${id}/related`);
  if (Array.isArray(data)) return data.map(normalizeProduct);
  if (Array.isArray(data?.products)) return data.products.map(normalizeProduct);
  return [];
}

/**
 * Get Q&A for a product.
 */
export async function getProductQA(id) {
  const { data } = await api.get(`/api/products/${id}/qa`);
  if (Array.isArray(data)) return data.map(normalizeQaEntry);
  if (Array.isArray(data?.questions))
    return data.questions.map(normalizeQaEntry);
  return [];
}
