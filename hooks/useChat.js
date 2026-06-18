import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  getChatInbox,
  getChatThread,
  sendMessage,
  markThreadRead,
} from "../services/chatService";
import { queryKeys } from "../constants/queryKeys";
import { useAuthStore } from "../store/authStore";

/**
 * Chat inbox — all conversations.
 * FIXED: raised staleTime to 60s (was 30s) to reduce unnecessary refetches
 * when switching between tabs quickly. A useFocusEffect guard in messages.js
 * handles stale-while-revalidate for longer gaps.
 */
export function useChatInbox() {
  return useQuery({
    queryKey: queryKeys.chat.inbox(),
    queryFn: getChatInbox,
    staleTime: 60 * 1000, // 60 seconds
  });
}

/**
 * Single order chat thread.
 */
export function useChatThread(id, contextType = "order") {
  return useQuery({
    queryKey: [...queryKeys.chat.thread(id), contextType],
    queryFn: () => getChatThread(id, contextType),
    enabled: !!id,
    staleTime: 0, // Always fresh — SSE handles live updates
  });
}

/**
 * Send a message in a chat thread.
 * Optimistically inserts the message into the cache with correct sender info
 * so it immediately appears on the right side (purple bubble) without flicker.
 */
export function useSendMessage(id, contextType = "order") {
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);

  return useMutation({
    mutationFn: (content) => sendMessage(id, content, contextType),

    onMutate: async (content) => {
      await queryClient.cancelQueries({
        queryKey: [...queryKeys.chat.thread(id), contextType],
      });
      const previous = queryClient.getQueryData([...queryKeys.chat.thread(id), contextType]);

      const optimisticMessage = {
        _id: `optimistic_${Date.now()}`,
        content,
        sender: user?._id || "me",
        senderRole: user?.role || "customer",
        createdAt: new Date().toISOString(),
        isOptimistic: true,
      };

      queryClient.setQueryData([...queryKeys.chat.thread(id), contextType], (old) => ({
        ...old,
        messages: [...(old?.messages || []), optimisticMessage],
      }));

      return { previous };
    },

    onError: (_, __, context) => {
      if (context?.previous) {
        queryClient.setQueryData(
          [...queryKeys.chat.thread(id), contextType],
          context.previous,
        );
      }
    },

    onSettled: () => {
      queryClient.invalidateQueries({
        queryKey: [...queryKeys.chat.thread(id), contextType],
      });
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
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.chat.inbox() });
    },
  });
}
