import { useQuery, useInfiniteQuery } from "@tanstack/react-query";
import {
  getPublicProducts,
  getProductById,
  getSuggestedProducts,
  getRecentlyViewed,
  getRelatedProducts,
  getProductQA,
} from "../services/productService";
import { queryKeys } from "../constants/queryKeys";

/**
 * Infinite scroll hook for product listings.
 */
export function useProductList(filters = {}) {
  return useInfiniteQuery({
    queryKey: queryKeys.products.list(filters),
    queryFn: ({ pageParam = 1 }) =>
      getPublicProducts({ ...filters, page: pageParam, limit: 20 }),
    getNextPageParam: (lastPage) => {
      const page = lastPage?.page ?? lastPage?.pagination?.page ?? 1;

      const totalPages =
        lastPage?.totalPages ??
        lastPage?.pagination?.totalPages ??
        lastPage?.pagination?.pages ??
        1;

      if (page < totalPages) {
        return page + 1;
      }
      return undefined;
    },
    initialPageParam: 1,
    staleTime: 2 * 60 * 1000, // 2 minutes
  });
}

/**
 * Single product detail.
 */
export function useProduct(id) {
  return useQuery({
    queryKey: queryKeys.products.detail(id),
    queryFn: () => getProductById(id),
    enabled: !!id,
    staleTime: 5 * 60 * 1000,
  });
}

/**
 * Suggested products (personalized).
 */
export function useSuggestedProducts() {
  return useQuery({
    queryKey: queryKeys.products.suggested(),
    queryFn: getSuggestedProducts,
    staleTime: 5 * 60 * 1000,
  });
}

/**
 * Recently viewed products.
 */
export function useRecentlyViewed() {
  return useQuery({
    queryKey: queryKeys.products.recentlyViewed(),
    queryFn: getRecentlyViewed,
    staleTime: 2 * 60 * 1000,
  });
}

/**
 * Related products for a product.
 */
export function useRelatedProducts(id) {
  return useQuery({
    queryKey: queryKeys.products.related(id),
    queryFn: () => getRelatedProducts(id),
    enabled: !!id,
    staleTime: 10 * 60 * 1000,
  });
}

/**
 * Q&A for a product.
 */
export function useProductQA(id) {
  return useQuery({
    queryKey: queryKeys.products.qa(id),
    queryFn: () => getProductQA(id),
    enabled: !!id,
    staleTime: 10 * 60 * 1000,
  });
}
