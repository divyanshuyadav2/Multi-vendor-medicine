'use client';

import { useMemo } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSession } from '@/features/auth/session-provider';
import { cartKeys } from '@/features/cart/hooks';
import { storeDefaultCardId } from '@/features/payment/cards';
import { paymentKeys } from '@/features/payment/hooks';
import { useRecurringStore } from '@/features/recurring/store';
import { recurringPayload } from '@/features/recurring/utils';
import { useI18n } from '@/i18n/i18n-provider';
import { checkoutApi, type PlaceOrderRequest } from './api';
import type { CardUpdate, DeliveryOption, PaymentPreview, SelfPickupForm } from './types';

export const checkoutKeys = {
  all: ['checkout'] as const,
  data: (userId: string, language: string, productId: string | null, recurring: unknown) =>
    [...checkoutKeys.all, 'data', userId, language, productId, recurring] as const,
  preview: (userId: string, language: string, delivery: DeliveryOption, addressId: number, recurring: unknown) =>
    [...checkoutKeys.all, 'preview', userId, language, delivery, addressId, recurring] as const,
  selfPickup: (userId: string) => [...checkoutKeys.all, 'self-pickup', userId] as const,
};

/** `{ is_recurring, discount_phase, recurring_details }` for every checkout request. */
export function useRecurringPayload() {
  const selections = useRecurringStore((state) => state.selections);
  return useMemo(() => recurringPayload(Object.values(selections)), [selections]);
}

export function useCheckoutData(productId: string | null) {
  const { session } = useSession();
  const { language } = useI18n();
  const recurring = useRecurringPayload();
  return useQuery({
    queryKey: checkoutKeys.data(session?.userId ?? '', language, productId, recurring),
    queryFn: () => checkoutApi.load(productId, recurring),
    enabled: session !== null,
    placeholderData: keepPreviousData,
  });
}

/** Payment preview once delivery (and address) are chosen. */
export function usePaymentPreview(ready: boolean, delivery: DeliveryOption, addressId: number | null, productId: string | null) {
  const { session } = useSession();
  const { language } = useI18n();
  const recurring = useRecurringPayload();
  return useQuery({
    queryKey: checkoutKeys.preview(session?.userId ?? '', language, delivery, addressId ?? 0, recurring),
    queryFn: () =>
      checkoutApi.preview({
        delivery_option: delivery,
        address_id: addressId!,
        ...recurring,
        ...(productId ? { product_id: productId } : {}),
      }),
    enabled: ready && addressId !== null,
    placeholderData: keepPreviousData,
  });
}

export function useSelfPickup() {
  const { session } = useSession();
  return useQuery({
    queryKey: checkoutKeys.selfPickup(session?.userId ?? ''),
    queryFn: checkoutApi.selfPickup,
    enabled: session !== null,
  });
}

export function useCheckoutActions() {
  const queryClient = useQueryClient();
  const refresh = () => queryClient.invalidateQueries({ queryKey: checkoutKeys.all });
  return {
    saveSelfPickup: useMutation({ mutationFn: (form: SelfPickupForm) => checkoutApi.saveSelfPickup(form), onSuccess: refresh }),
    makeDefaultCard: useMutation({ mutationFn: (id: string) => checkoutApi.makeDefaultCard(id), onSuccess: refresh }),
    removeCard: useMutation({ mutationFn: (id: string) => checkoutApi.removeCard(id), onSuccess: refresh }),
    updateCard: useMutation({
      mutationFn: (update: CardUpdate) => checkoutApi.updateCard(update),
      // Angular: show the saved values on the card straight away instead of reloading the list.
      onSuccess: (_response, update) => {
        queryClient.setQueriesData<PaymentPreview>({ queryKey: [...checkoutKeys.all, 'preview'] }, (data) =>
          data
            ? {
                ...data,
                cards: data.cards.map((card) =>
                  card.id === update.payment_method_id
                    ? {
                        ...card,
                        is_default: update.set_default ? 1 : card.is_default,
                        card: { ...card.card, exp_month: update.exp_month, exp_year: update.exp_year },
                        billing_details: { ...card.billing_details, name: update.name, phone: update.phone, address: update.address },
                      }
                    : update.set_default
                      ? { ...card, is_default: 0 }
                      : card,
                ),
              }
            : data,
        );
        if (update.set_default) storeDefaultCardId(update.payment_method_id);
        // My Account > Payment Methods reloads its own list.
        void queryClient.invalidateQueries({ queryKey: paymentKeys.all });
      },
    }),
    placeOrder: useMutation({
      mutationFn: (body: PlaceOrderRequest) => checkoutApi.placeOrder(body),
      onSuccess: () => void queryClient.invalidateQueries({ queryKey: cartKeys.all }),
    }),
  };
}
