import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  getSupportTickets,
  createSupportTicket,
  getSupportTicketById,
  replySupportTicket,
} from "../services/supportService";
import { queryKeys } from "../constants/queryKeys";
import { useAuthStore } from "../store/authStore";

export function useSupportTickets() {
  return useQuery({
    queryKey: queryKeys.support.list(),
    queryFn: getSupportTickets,
    staleTime: 2 * 60 * 1000,
  });
}

export function useSupportTicket(id) {
  return useQuery({
    queryKey: queryKeys.support.detail(id),
    queryFn: () => getSupportTicketById(id),
    enabled: !!id,
    staleTime: 30 * 1000,
  });
}

export function useCreateSupportTicket() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createSupportTicket,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.support.list() });
    },
  });
}

/**
 * - onMutate: immediately inserts the message into the cache with
 *   status: 'sending' so it shows up as a lighter bubble with a spinner.
 * - onError: marks the message as status: 'error' (keeps it in view so user
 *   can retry) — does NOT remove it from the cache.
 * - onSuccess: invalidates to replace optimistic data with real server data.
 */
export function useReplySupportTicket(ticketId) {
  const queryClient = useQueryClient();
  const user = useAuthStore.getState();

  return useMutation({
    mutationFn: (content) => replySupportTicket(ticketId, content),

    onMutate: async (content) => {
      // Cancel any in-flight queries for this ticket so they don't overwrite
      await queryClient.cancelQueries({
        queryKey: queryKeys.support.detail(ticketId),
      });

      // Snapshot previous state for rollback on full error
      const previous = queryClient.getQueryData(
        queryKeys.support.detail(ticketId),
      );

      const currentUser = useAuthStore.getState().user;

      // Optimistic message — shown immediately in the UI
      const optimisticId = `optimistic_${Date.now()}`;
      const optimisticMessage = {
        _id: optimisticId,
        content,
        senderRole: "customer",
        senderId: currentUser?._id || currentUser?.id || "me",
        createdAt: new Date().toISOString(),
        status: "sending", // UI uses this to show spinner
      };

      queryClient.setQueryData(queryKeys.support.detail(ticketId), (old) => ({
        ...old,
        messages: [...(old?.messages || []), optimisticMessage],
      }));

      return { previous, optimisticId };
    },

    onError: (_err, _content, context) => {
      if (!context) return;

      // Instead of reverting to previous (which removes the bubble), mark the
      // optimistic message as 'error' so the user sees the retry option.
      queryClient.setQueryData(
        queryKeys.support.detail(ticketId),
        (current) => {
          if (!current) return context.previous;
          return {
            ...current,
            messages: current.messages.map((m) =>
              m._id === context.optimisticId ? { ...m, status: "error" } : m,
            ),
          };
        },
      );
    },

    onSuccess: () => {
      // Replace optimistic data with real server data
      queryClient.invalidateQueries({
        queryKey: queryKeys.support.detail(ticketId),
      });
    },
  });
}
