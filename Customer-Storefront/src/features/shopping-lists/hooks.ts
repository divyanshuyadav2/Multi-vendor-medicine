'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ROUTES } from '@/config/routes';
import { useSession } from '@/features/auth/session-provider';
import { cartApi } from '@/features/cart/api';
import { cartKeys, useCartOwner } from '@/features/cart/hooks';
import { useI18n } from '@/i18n/i18n-provider';
import { notify } from '@/lib/notify';
import { shoppingListApi } from './api';
import type { ItemNotes, ListDetail, ListItem } from './types';

export const shoppingListKeys = {
  all: ['shopping-lists'] as const,
  lists: (userId: string, search = '') => [...shoppingListKeys.all, 'lists', userId, search] as const,
  detail: (listId: number, language: string) => [...shoppingListKeys.all, 'detail', listId, language] as const,
};

export function useShoppingLists({ enabled = true, search = '' }: { enabled?: boolean; search?: string } = {}) {
  const { session } = useSession();
  return useQuery({
    queryKey: shoppingListKeys.lists(session?.userId ?? 'anonymous', search),
    queryFn: () => shoppingListApi.lists(search),
    enabled: enabled && session !== null,
    placeholderData: keepPreviousData,
  });
}

export function useListDetail(listId: number) {
  const { language } = useI18n();
  return useQuery({
    queryKey: shoppingListKeys.detail(listId, language),
    queryFn: () => shoppingListApi.detail(listId),
    enabled: Number.isFinite(listId) && listId > 0,
  });
}

function useInvalidateLists() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: shoppingListKeys.all });
}

export function useCreateShoppingList() {
  const invalidate = useInvalidateLists();
  return useMutation({ mutationFn: shoppingListApi.create, onSuccess: invalidate });
}

export function useUpdateShoppingList() {
  const invalidate = useInvalidateLists();
  return useMutation({
    mutationFn: ({ listId, ...body }: { listId: number; name: string; is_primary: 0 | 1 }) => shoppingListApi.update(listId, body),
    onSuccess: invalidate,
  });
}

export function useDeleteShoppingList() {
  const invalidate = useInvalidateLists();
  return useMutation({ mutationFn: shoppingListApi.remove, onSuccess: invalidate });
}

/** Adds the product to the list, or removes it when `inList` is true. */
export function useToggleListItem() {
  const invalidate = useInvalidateLists();
  return useMutation({
    mutationFn: ({ productId, listId, inList }: { productId: number; listId: number; inList: boolean }) =>
      inList ? shoppingListApi.removeProduct(productId, listId) : shoppingListApi.addProduct(productId, listId),
    onSuccess: invalidate,
  });
}

/** Removes an item from the list page (by the item's `id`, as Angular did). */
export function useRemoveListItem(listId: number) {
  const invalidate = useInvalidateLists();
  return useMutation({ mutationFn: (itemId: number) => shoppingListApi.removeProduct(itemId, listId), onSuccess: invalidate });
}

/** Saves an item's comment / priority / need / has and patches the cached list, as Angular patched the row. */
export function useSetItemNotes(listId: number) {
  const queryClient = useQueryClient();
  const { language } = useI18n();
  return useMutation({
    mutationFn: ({ productId, notes }: { productId: number; notes: ItemNotes }) => shoppingListApi.setNotes(listId, productId, notes),
    onSuccess: (_, { productId, notes }) =>
      queryClient.setQueryData<ListDetail>(
        shoppingListKeys.detail(listId, language),
        (detail) =>
          detail && {
            ...detail,
            items: detail.items.map((item) =>
              item.product_id === productId
                ? {
                    ...item,
                    shopping_list_comment: notes.comment,
                    shopping_list_priority: notes.priority,
                    shopping_list_needs: notes.needs,
                    shopping_list_has: notes.has,
                  }
                : item,
            ),
          },
      ),
  });
}

/** Saves a new item order; the page shows it right away and rolls back on failure. */
export function useReorderItems(listId: number) {
  const queryClient = useQueryClient();
  const { language } = useI18n();
  const key = shoppingListKeys.detail(listId, language);
  return useMutation({
    mutationFn: (productIds: number[]) => shoppingListApi.reorder(listId, productIds),
    onMutate: async (productIds) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<ListDetail>(key);
      if (previous) {
        // The dragged (possibly filtered) rows in their new order, then any rows that weren't shown.
        const byId = new Map(previous.items.map((item) => [item.product_id, item]));
        const moved = productIds.flatMap((id) => byId.get(id) ?? []);
        queryClient.setQueryData<ListDetail>(key, {
          ...previous,
          items: [...moved, ...previous.items.filter((item) => !productIds.includes(item.product_id))],
        });
      }
      return { previous };
    },
    onError: (_, __, context) => context?.previous && queryClient.setQueryData(key, context.previous),
  });
}

/** Adds list items to the cart, then opens checkout (Angular: WishlistComponent.checkout). */
export function useCheckoutItems() {
  const { t } = useI18n();
  const router = useRouter();
  const owner = useCartOwner();
  const queryClient = useQueryClient();
  const [pending, setPending] = useState(false);

  const run = async (items: ListItem[]) => {
    if (!items.length) return void notify.toast(t('Please select at least 1 item'), 'error');
    setPending(true);
    try {
      await Promise.all(
        items.map((item) =>
          cartApi.save(owner(), {
            product_id: item.product_id,
            quantity: Number(item.quantity) || 1,
            // Angular sent the list price; the API applies the discount.
            price: Number(item.price) || 0,
            product_variants: 0,
            selected_attribute: [],
            has_any_recurrence: false,
          }),
        ),
      );
      void notify.toast(`${items.length} ${t('item(s) added to cart')}`);
      router.push(ROUTES.checkoutAddress());
    } catch {
      void notify.toast(t('Failed to add some items to cart. Please try again.'), 'error');
    } finally {
      // Some items may have been added even when another failed.
      void queryClient.invalidateQueries({ queryKey: cartKeys.all });
      setPending(false);
    }
  };

  return { run, pending };
}
