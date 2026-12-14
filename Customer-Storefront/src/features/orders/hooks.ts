'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSession } from '@/features/auth/session-provider';
import { useI18n } from '@/i18n/i18n-provider';
import { ordersApi, type OrdersQuery } from './api';

export const orderKeys = {
  all: ['orders'] as const,
  list: (userId: string, language: string, query: OrdersQuery) => [...orderKeys.all, 'list', userId, language, query] as const,
  search: (userId: string, language: string, keywords: string) => [...orderKeys.all, 'search', userId, language, keywords] as const,
  detail: (userId: string, language: string, orderId: string) => [...orderKeys.all, 'detail', userId, language, orderId] as const,
  reorder: (userId: string, language: string) => [...orderKeys.all, 'reorder', userId, language] as const,
};

function useOwner() {
  const { session } = useSession();
  const { language } = useI18n();
  return { userId: session?.userId ?? 'anonymous', language, signedIn: session !== null };
}

export function useOrders(query: OrdersQuery) {
  const { userId, language, signedIn } = useOwner();
  return useQuery({
    queryKey: orderKeys.list(userId, language, query),
    queryFn: () => ordersApi.list(query),
    enabled: signedIn,
    placeholderData: keepPreviousData,
  });
}

export function useOrderSearch(keywords: string) {
  const { userId, language, signedIn } = useOwner();
  return useQuery({
    queryKey: orderKeys.search(userId, language, keywords),
    queryFn: () => ordersApi.search(keywords),
    enabled: signedIn && keywords.trim() !== '',
  });
}

export function useOrderDetail(orderId: string) {
  const { userId, language, signedIn } = useOwner();
  return useQuery({
    queryKey: orderKeys.detail(userId, language, orderId),
    queryFn: () => ordersApi.detail(orderId),
    enabled: signedIn && orderId !== '',
  });
}

export function useReorderProducts() {
  const { userId, language, signedIn } = useOwner();
  return useQuery({ queryKey: orderKeys.reorder(userId, language), queryFn: ordersApi.reorderProducts, enabled: signedIn });
}

/** Cancels one order item, then reloads every order list. */
export function useCancelOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ordersApi.cancel,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: orderKeys.all }),
  });
}
