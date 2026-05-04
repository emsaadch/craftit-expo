import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getOrders, getOrderById, cancelOrder } from "../services/orderService";
import { submitReview } from "../services/reviewService";
import { queryKeys } from "../constants/queryKeys";

/**
 * Orders list for authenticated customer.
 * StaleTime is 10 min — users check the app occasionally rather than
 * continuously. The useFocusEffect guard in orders.js is kept in sync.
 */
export function useOrders() {
  return useQuery({
    queryKey: queryKeys.orders.all,
    queryFn: getOrders,
    staleTime: 10 * 60 * 1000, // 10 minutes
  });
}

/**
 * Single order detail.
 */
export function useOrder(id) {
  return useQuery({
    queryKey: queryKeys.orders.detail(id),
    queryFn: () => getOrderById(id),
    enabled: !!id,
    staleTime: 30 * 1000,
  });
}

/**
 * Cancel an order.
 */
export function useCancelOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reason }) => cancelOrder(id, reason),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.orders.detail(variables.id),
      });
      queryClient.invalidateQueries({ queryKey: queryKeys.orders.all });
    },
  });
}

/**
 * Submit a review for a completed order.
 */
export function useSubmitReview() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: submitReview,
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.orders.detail(variables.orderId),
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.orders.review(variables.orderId),
      });
    },
  });
}
