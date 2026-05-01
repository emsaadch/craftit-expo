import { create } from "zustand";

/**
 * Wishlist store — maintains a Set of wishlisted product IDs for O(1) lookup.
 * Hydrated from GET /api/users/wishlist on app load.
 * All mutations are optimistic — API calls happen in the hook layer.
 */
export const useWishlistStore = create((set, get) => ({
  /** @type {Set<string>} */
  wishlistIds: new Set(),

  makeKey: (itemId, itemType = "product") => `${itemType}:${itemId}`,

  /**
   * Populate the store from an array of product objects or IDs.
   * @param {Array} products - Array of product objects or ID strings
   */
  hydrate: (items) => {
    const ids = items.map((item) => {
      if (typeof item === "string") return `product:${item}`;
      const itemType = item.itemType || "product";
      return `${itemType}:${item._id}`;
    });
    set({ wishlistIds: new Set(ids) });
  },

  /**
   * Check if a product is wishlisted.
   */
  has: (itemId, itemType = "product") =>
    get().wishlistIds.has(get().makeKey(itemId, itemType)),

  /**
   * Optimistically add a product to the wishlist.
   */
  add: (itemId, itemType = "product") => {
    set((state) => {
      const next = new Set(state.wishlistIds);
      next.add(get().makeKey(itemId, itemType));
      return { wishlistIds: next };
    });
  },

  /**
   * Optimistically remove a product from the wishlist.
   */
  remove: (itemId, itemType = "product") => {
    set((state) => {
      const next = new Set(state.wishlistIds);
      next.delete(get().makeKey(itemId, itemType));
      return { wishlistIds: next };
    });
  },

  /**
   * Toggle a product wishlist status.
   * Returns the new state (true = added, false = removed).
   */
  toggle: (itemId, itemType = "product") => {
    const isWishlisted = get().has(itemId, itemType);
    if (isWishlisted) {
      get().remove(itemId, itemType);
      return false;
    } else {
      get().add(itemId, itemType);
      return true;
    }
  },

  /**
   * Revert a toggle (used when API call fails).
   */
  revert: (itemId, wasWishlisted, itemType = "product") => {
    if (wasWishlisted) {
      get().add(itemId, itemType);
    } else {
      get().remove(itemId, itemType);
    }
  },
}));
