import api from "./api";

function normalizeWishlistItem(item = {}) {
  return {
    ...item,
    _id: item._id || item.id,
    itemType: item.itemType || "product",
    pricePerUnit: item.pricePerUnit ?? item.price ?? 0,
    imageUrl: item.imageUrl || item.images?.[0] || item.model3D?.thumbnailUrl || null,
  };
}

/**
 * Get the authenticated user's wishlist.
 * Returns array of product objects.
 */
export async function getWishlist() {
  const { data } = await api.get("/api/users/wishlist");
  const wishlist = Array.isArray(data)
    ? data
    : Array.isArray(data?.wishlist)
      ? data.wishlist
      : [];
  return wishlist.map(normalizeWishlistItem);
}

/**
 * Add a product to the wishlist.
 */
export async function addToWishlist(itemId, itemType = "product") {
  try {
    const { data } = await api.post("/api/users/wishlist", {
      itemId,
      itemType,
    });
    return data;
  } catch (error) {
    if (error?.response?.status === 409) {
      return { success: true, alreadyExists: true };
    }
    throw error;
  }
}

/**
 * Remove a product from the wishlist.
 */
export async function removeFromWishlist(itemId, itemType = "product") {
  const { data } = await api.delete("/api/users/wishlist", {
    data: {
      itemId,
      itemType,
    },
  });
  return data;
}
