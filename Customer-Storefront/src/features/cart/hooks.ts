'use client';

import { useMemo, useRef } from 'react';
import { keepPreviousData, useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import { useProfile } from '@/features/account/hooks';
import { useSession } from '@/features/auth/session-provider';
import { productApi } from '@/features/product/api';
import type { ProductDetails } from '@/features/product/types';
import { useReadyLocation } from '@/features/location/store';
import { useRecurringStore } from '@/features/recurring/store';
import { recurringDetail } from '@/features/recurring/utils';
import { useI18n } from '@/i18n/i18n-provider';
import { cartApi, type CartOwner, type RecurrenceDetail } from './api';
import { getGuestCartId } from './guest-cart';
import { extractTheians, withFirstOrderDiscount } from './utils';

export const cartKeys = {
  all: ['cart'] as const,
  count: (ownerKey: string) => [...cartKeys.all, 'count', ownerKey] as const,
  detail: (ownerKey: string, language: string, lat: number, lng: number, recurrence: RecurrenceDetail[]) =>
    [...cartKeys.all, 'detail', ownerKey, language, lat, lng, recurrence] as const,
  saveForLater: (ownerKey: string, language: string) => [...cartKeys.all, 'save-for-later', ownerKey, language] as const,
};

function useOwnerKey() {
  const { session } = useSession();
  return session ? `user:${session.userId}` : 'guest';
}

/**
 * Number of items in the cart, for the header badge (Angular:
 * CartService.product$). After adding/removing items, invalidate
 * `cartKeys.all` rather than incrementing a counter by hand.
 */
export function useCartCount() {
  const { session } = useSession();

  return useQuery({
    queryKey: cartKeys.count(session ? `user:${session.userId}` : 'guest'),
    queryFn: () =>
      session ? cartApi.totalCount({ user_id: session.userId, unique_id: null }) : cartApi.totalCount({ user_id: null, unique_id: getGuestCartId() }),
    staleTime: 60_000,
  });
}

/** Returns the current cart owner: the signed-in user, or the guest cart id. Call it when sending, not during render. */
export function useCartOwner() {
  const { session } = useSession();
  return (): CartOwner => (session ? { user_id: session.userId, unique_id: null } : { user_id: null, unique_id: getGuestCartId() });
}

/**
 * The cart with totals and the rows under it. Recurring choices are sent with
 * the request (the API prices them), and the first-order discount is added
 * when the API leaves it out.
 */
export function useCart() {
  const { language } = useI18n();
  const ownerKey = useOwnerKey();
  const owner = useCartOwner();
  const location = useReadyLocation();
  const selections = useRecurringStore((state) => state.selections);

  // Products in the cart as last loaded (Angular built the request from its current cart_detail).
  const lastProductIds = useRef<number[]>([]);
  const recurrence: RecurrenceDetail[] = useMemo(
    () =>
      Object.values(selections).map((selection) => {
        const detail = recurringDetail(selection);
        return {
          product_id: detail.product_id,
          is_recurrence: true,
          recurring_promo_id: detail.recurring_promo_id,
          recurrence_id: detail.recurrence_id,
          recurrence_title: detail.recurrence_title,
          recurrence_days: detail.recurrence_days,
          start_date: detail.start_date,
          first_order_value: detail.first_order_value,
          first_order_type: detail.first_order_type,
          recurring_value: detail.recurring_value,
          recurring_type: detail.recurring_type,
        };
      }),
    [selections],
  );

  const query = useQuery({
    // The non-recurring entries aren't in the key: they never change the price.
    queryKey: cartKeys.detail(ownerKey, language, location?.lat ?? 0, location?.lng ?? 0, recurrence),
    queryFn: async () => {
      // Angular (buildGetCartRequest): every cart product, `is_recurrence: false` unless chosen.
      const chosen = new Set(recurrence.map((detail) => detail.product_id));
      const others = [...new Set(lastProductIds.current)].filter((id) => !chosen.has(id)).map((id) => ({ product_id: id, is_recurrence: false }));
      const cart = await cartApi.get(owner(), location!, [...recurrence, ...others]);
      lastProductIds.current = cart.rows.flatMap((row) => (row.cart_item?.product_id ? [Number(row.cart_item.product_id)] : []));
      return cart;
    },
    enabled: location !== null,
    placeholderData: keepPreviousData,
  });

  const totals = useMemo(() => (query.data ? withFirstOrderDiscount(query.data.totals, query.data.rows, selections) : undefined), [query.data, selections]);
  return { ...query, totals };
}

/** Theians balance: from the cart response, else from the profile (signed-in only). */
export function useTheiansBalance(fromCart: number | undefined) {
  const { session } = useSession();
  const { data: profile } = useProfile();
  if (fromCart && fromCart > 0) return fromCart;
  if (!session || !profile) return 0;
  const record = profile as unknown as Record<string, unknown>;
  return extractTheians({ ...record, user: record });
}

export function useSaveForLater() {
  const { language } = useI18n();
  const ownerKey = useOwnerKey();
  const owner = useCartOwner();
  const location = useReadyLocation();
  return useQuery({
    queryKey: cartKeys.saveForLater(ownerKey, language),
    queryFn: () => cartApi.saveForLater(owner(), location!),
    enabled: location !== null,
  });
}

/** Cart changes; each refreshes the cart, the saved-for-later list and the header count. */
export function useCartActions() {
  const owner = useCartOwner();
  const queryClient = useQueryClient();
  const onSuccess = () => queryClient.invalidateQueries({ queryKey: cartKeys.all });
  return {
    remove: useMutation({ mutationFn: (cartId: number) => cartApi.remove(owner(), cartId), onSuccess }),
    updateQuantity: useMutation({
      mutationFn: (vars: { cartId: number; quantity: number; productId: number }) => cartApi.updateQuantity(owner(), vars.cartId, vars.quantity, vars.productId),
      onSuccess,
    }),
    setInCheckout: useMutation({
      mutationFn: (vars: { cartItemId: number; checkout: boolean }) => cartApi.setInCheckout(owner(), vars.cartItemId, vars.checkout),
      onSuccess,
    }),
    moveToSaveForLater: useMutation({ mutationFn: (cartId: number) => cartApi.moveToSaveForLater(owner(), cartId), onSuccess }),
    moveToCart: useMutation({ mutationFn: (cartId: number) => cartApi.moveToCart(owner(), cartId), onSuccess }),
  };
}

/**
 * Product details for each cart / checkout line (Angular: patchStoreNames and
 * loadProductTaxPercents). They fill the seller name and the struck-out list
 * price when the cart response leaves them out. Shares the product page's
 * cache, so each product is fetched once.
 */
export function useLineProductDetails(items: { product_id: number; product_name: string }[]) {
  const { language } = useI18n();
  const { session } = useSession();
  const userId = session?.userId;
  const results = useQueries({
    queries: items.map((item) => {
      const slug = `${item.product_id}-${(item.product_name || '').toLowerCase().replace(/\s+/g, '-')}`;
      return {
        // Same key as productKeys.details (not imported: product hooks import this module).
        queryKey: ['product', 'details', slug, language, userId ?? 'guest'],
        queryFn: () => productApi.details(slug, userId),
        staleTime: 5 * 60_000,
        retry: false,
      };
    }),
  });
  const map = new Map<number, ProductDetails>();
  results.forEach((result, i) => {
    if (result.data?.product) map.set(Number(items[i].product_id), result.data.product);
  });
  return map;
}
