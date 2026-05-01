import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  getSupportTickets,
  createSupportTicket,
  getSupportTicketById,
  replySupportTicket,
} from '../services/supportService';
import { queryKeys } from '../constants/queryKeys';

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

export function useReplySupportTicket(id) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (content) => replySupportTicket(id, content),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.support.detail(id) });
    },
  });
}
