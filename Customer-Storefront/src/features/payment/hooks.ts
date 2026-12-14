'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSession } from '@/features/auth/session-provider';
import { paymentApi } from './api';

export const paymentKeys = {
  all: ['payment-methods'] as const,
  list: (userId: string) => [...paymentKeys.all, userId] as const,
};

export function useSavedCards() {
  const { session } = useSession();
  return useQuery({
    queryKey: paymentKeys.list(session?.userId ?? ''),
    queryFn: paymentApi.cards,
    enabled: Boolean(session),
  });
}

export function useCardActions() {
  const queryClient = useQueryClient();
  const refresh = () => queryClient.invalidateQueries({ queryKey: paymentKeys.all });
  return {
    makeDefault: useMutation({ mutationFn: paymentApi.makeDefault, onSuccess: refresh }),
    remove: useMutation({ mutationFn: paymentApi.remove, onSuccess: refresh }),
  };
}
