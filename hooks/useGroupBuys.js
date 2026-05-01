import {
  useQuery,
  useMutation,
  useQueryClient,
  useInfiniteQuery,
} from "@tanstack/react-query";
import {
  getPublicGroupBuys,
  getPublicGroupBuysPage,
  getGroupBuyById,
  joinGroupBuy,
  leaveGroupBuy,
} from "../services/groupBuyService";
import { queryKeys } from "../constants/queryKeys";

export function useGroupBuys(filters = {}) {
  return useQuery({
    queryKey: queryKeys.groupBuys.list(filters),
    queryFn: () => getPublicGroupBuys(filters),
    staleTime: 2 * 60 * 1000,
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
    staleTime: 2 * 60 * 1000,
  });
}

export function useGroupBuy(id) {
  return useQuery({
    queryKey: queryKeys.groupBuys.detail(id),
    queryFn: () => getGroupBuyById(id),
    enabled: !!id,
    staleTime: 1 * 60 * 1000,
  });
}

export function useJoinGroupBuy() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }) => joinGroupBuy(id, payload),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.groupBuys.detail(id),
      });
      queryClient.invalidateQueries({ queryKey: queryKeys.groupBuys.all });
    },
  });
}

export function useLeaveGroupBuy() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => leaveGroupBuy(id),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.groupBuys.detail(id),
      });
      queryClient.invalidateQueries({ queryKey: queryKeys.groupBuys.all });
    },
  });
}
