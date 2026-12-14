'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSession } from '@/features/auth/session-provider';
import { cartApi, type SaveCartRequest } from '@/features/cart/api';
import { cartKeys, useCartOwner } from '@/features/cart/hooks';
import { recurringApi } from '@/features/recurring/api';
import { useI18n } from '@/i18n/i18n-provider';
import { productApi } from './api';

export const productKeys = {
  all: ['product'] as const,
  details: (slug: string, language: string, userId: string) => [...productKeys.all, 'details', slug, language, userId] as const,
  follow: (storeId: number, userId: string) => [...productKeys.all, 'follow', storeId, userId] as const,
  offers: (productId: number) => [...productKeys.all, 'recurring-offers', productId] as const,
};

export function useProductDetails(slug: string) {
  const { language } = useI18n();
  const { session } = useSession();
  return useQuery({
    queryKey: productKeys.details(slug, language, session?.userId ?? 'guest'),
    queryFn: () => productApi.details(slug, session?.userId),
    retry: false,
  });
}

/** Subscribe-and-save offers for the product (empty when none). */
export function useProductOffers(productId: number | undefined) {
  return useQuery({
    queryKey: productKeys.offers(productId ?? 0),
    queryFn: () => recurringApi.byProducts([productId!]),
    enabled: productId !== undefined,
    staleTime: 5 * 60_000,
  });
}

export function useStoreFollow(storeId: number | undefined) {
  const { session } = useSession();
  const queryClient = useQueryClient();
  const key = productKeys.follow(storeId ?? 0, session?.userId ?? 'guest');

  const status = useQuery({
    queryKey: key,
    queryFn: () => productApi.followStatus(storeId!),
    enabled: storeId !== undefined && session !== null,
  });

  const toggle = useMutation({
    mutationFn: (follow: boolean) => productApi.setFollowing(storeId!, follow),
    // Optimistic, rolled back on failure (as in Angular).
    onMutate: async (follow) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<{ following: boolean; followers: number }>(key);
      if (previous) {
        queryClient.setQueryData(key, {
          following: follow,
          followers: Math.max(0, previous.followers + (follow ? 1 : -1)),
        });
      }
      return { previous };
    },
    onError: (_error, _follow, context) => queryClient.setQueryData(key, context?.previous),
    onSuccess: (result, follow) => {
      // Some API versions omit the count; keep the optimistic one then.
      const current = queryClient.getQueryData<{ following: boolean; followers: number }>(key);
      queryClient.setQueryData(key, { following: follow, followers: result.followers || current?.followers || 0 });
    },
  });

  return { status, toggle };
}

export function useAddToCart() {
  const owner = useCartOwner();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (item: SaveCartRequest) => cartApi.save(owner(), item),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: cartKeys.all }),
  });
}
