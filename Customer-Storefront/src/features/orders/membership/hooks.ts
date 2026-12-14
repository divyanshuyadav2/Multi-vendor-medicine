'use client';

import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSession } from '@/features/auth/session-provider';
import { useI18n } from '@/i18n/i18n-provider';
import { orderKeys } from '../hooks';
import { membershipApi } from './api';
import { withDeliveryOverride } from './utils';

export const membershipKeys = {
  list: (userId: string, language: string, page: number, pageSize: number) => [...orderKeys.all, 'membership', userId, language, page, pageSize] as const,
};

export function useMembershipOrders(page: number, pageSize: number) {
  const { session } = useSession();
  const { language } = useI18n();
  return useQuery({
    queryKey: membershipKeys.list(session?.userId ?? 'anonymous', language, page, pageSize),
    queryFn: async () => {
      const result = await membershipApi.list({ page, pageSize });
      return { ...result, items: result.items.map(withDeliveryOverride) };
    },
    enabled: session !== null,
    placeholderData: keepPreviousData,
  });
}

/** Reloads every order list (after skip, cancel or an edit). */
export function useRefreshOrders() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: orderKeys.all });
}
