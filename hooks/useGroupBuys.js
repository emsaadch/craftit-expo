import { useQuery, useInfiniteQuery } from "@tanstack/react-query";
import {
  getPublicGroupBuys,
  getPublicGroupBuysPage,
  getGroupBuyById,
  getMyGroupBuys,
} from "../services/groupBuyService";
import { queryKeys } from "../constants/queryKeys";

export function useGroupBuys(filters = {}) {
  return useQuery({
    queryKey: queryKeys.groupBuys.list(filters),
    queryFn: () => getPublicGroupBuys(filters),
    staleTime: 10 * 60 * 1000,
  });
}

export function useInfiniteGroupBuys(filters = {}) {
  return useInfiniteQuery({
    queryKey: queryKeys.groupBuys.list({ ...filters, mode: "infinite" }),
    queryFn: ({ pageParam = 1 }) =>
      getPublicGroupBuysPage({ ...filters, page: pageParam, limit: 12 }),
    getNextPageParam: (lastPage) => {
      if ((lastPage?.page || 1) < (lastPage?.totalPages || 1)) {
        return (lastPage.page || 1) + 1;
      }
      return undefined;
    },
    initialPageParam: 1,
    staleTime: 10 * 60 * 1000,
  });
}

export function useGroupBuy(id) {
  return useQuery({
    queryKey: queryKeys.groupBuys.detail(id),
    queryFn: () => getGroupBuyById(id),
    enabled: !!id,
    staleTime: 5 * 60 * 1000,
  });
}

/**
 * Group buys the authenticated customer has joined.
 * Accepts an optional `enabled` flag so the Orders screen can lazy-load
 * this query only when the Group Buys tab is first opened.
 */
export function useMyGroupBuys({ enabled = true } = {}) {
  return useQuery({
    queryKey: queryKeys.groupBuys.mine(),
    queryFn: getMyGroupBuys,
    staleTime: 10 * 60 * 1000,
    enabled,
  });
}
