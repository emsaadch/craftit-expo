import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  getWishlist,
  addToWishlist,
  removeFromWishlist,
} from "../services/wishlistService";
import { useWishlistStore } from "../store/wishlistStore";
import { useAuthStore } from "../store/authStore";
import { queryKeys } from "../constants/queryKeys";

const inFlightWishlistUpdates = new Set();

/**
 * Fetch wishlist and hydrate the wishlist store.
 */
export function useWishlist() {
  const hydrate = useWishlistStore((s) => s.hydrate);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  return useQuery({
    queryKey: queryKeys.wishlist.all(),
    queryFn: async () => {
      const data = await getWishlist();
      hydrate(data);
      return data;
    },
    enabled: isAuthenticated,
    staleTime: 2 * 60 * 1000,
  });
}

/**
 * Toggle wishlist — optimistic toggle in store, revert on API failure.
 */
export function useWishlistToggle() {
  const queryClient = useQueryClient();
  const toggle = useWishlistStore((s) => s.toggle);
  const revert = useWishlistStore((s) => s.revert);
  const has = useWishlistStore((s) => s.has);

  return useMutation({
    mutationFn: async (payload) => {
      const itemId = typeof payload === "string" ? payload : payload?.itemId;
      const itemType =
        typeof payload === "string"
          ? "product"
          : payload?.itemType || "product";
      const key = `${itemType}:${itemId}`;

      if (inFlightWishlistUpdates.has(key)) return;
      inFlightWishlistUpdates.add(key);

      const wasWishlisted = has(itemId, itemType);
      // Optimistic update
      toggle(itemId, itemType);
      try {
        if (wasWishlisted) {
          await removeFromWishlist(itemId, itemType);
        } else {
          await addToWishlist(itemId, itemType);
        }
      } catch (err) {
        // Revert on API failure
        revert(itemId, wasWishlisted, itemType);
        throw err;
      } finally {
        inFlightWishlistUpdates.delete(key);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.wishlist.all() });
    },
  });
}
