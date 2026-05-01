import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  getChatInbox,
  getChatThread,
  sendMessage,
  markThreadRead,
} from '../services/chatService';
import { queryKeys } from '../constants/queryKeys';

/**
 * Chat inbox — all conversations.
 */
export function useChatInbox() {
  return useQuery({
    queryKey: queryKeys.chat.inbox(),
    queryFn: getChatInbox,
    staleTime: 30 * 1000,
  });
}

/**
 * Single order chat thread.
 */
export function useChatThread(orderId) {
  return useQuery({
    queryKey: queryKeys.chat.thread(orderId),
    queryFn: () => getChatThread(orderId),
    enabled: !!orderId,
    staleTime: 0, // Always fresh — SSE handles live updates
  });
}

/**
 * Send a message in a chat thread.
 * Optimistically inserts the message into the cache.
 */
export function useSendMessage(orderId) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (content) => sendMessage(orderId, content),

    // Optimistic update
    onMutate: async (content) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.chat.thread(orderId) });
      const previous = queryClient.getQueryData(queryKeys.chat.thread(orderId));

      const optimisticMessage = {
        _id: `optimistic_${Date.now()}`,
        content,
        sender: 'me', // Will be corrected on server response
        createdAt: new Date().toISOString(),
        isOptimistic: true,
      };

      queryClient.setQueryData(queryKeys.chat.thread(orderId), (old) => ({
        ...old,
        messages: [...(old?.messages || []), optimisticMessage],
      }));

      return { previous };
    },

    onError: (_, __, context) => {
      // Revert on error
      if (context?.previous) {
        queryClient.setQueryData(queryKeys.chat.thread(orderId), context.previous);
      }
    },

    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.chat.thread(orderId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.chat.inbox() });
    },
  });
}

/**
 * Mark thread as read.
 */
export function useMarkThreadRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: markThreadRead,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.chat.inbox() });
    },
  });
}
