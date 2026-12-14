'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { RotateCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { ROUTES } from '@/config/routes';
import { useRecurringStore } from '@/features/recurring/store';
import { useT } from '@/i18n/i18n-provider';
import { errorMessage, type ApiResponse } from '@/lib/api/types';
import { notify } from '@/lib/notify';
import { CartLine, CorruptedLine } from '../components/cart-line';
import { CartRails } from '../components/cart-rails';
import { CheckoutConfirmDialog } from '../components/checkout-confirm-dialog';
import { OrderSummary } from '../components/order-summary';
import { useCart, useCartActions, useLineProductDetails, useTheiansBalance } from '../hooks';
import type { CartItem, CartRow } from '../types';
import { isCorrupted, isInCheckout, strikePrices } from '../utils';

/** /viewcart (Angular: CartComponent). */
export function CartView() {
  const t = useT();
  const router = useRouter();
  const summaryRef = useRef<HTMLDivElement>(null);
  const { data, totals, isPending, isError, error, refetch, isFetching } = useCart();
  const actions = useCartActions();
  const clearRecurring = useRecurringStore((state) => state.clear);
  const theians = useTheiansBalance(data?.theians);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const rawRows = data?.rows ?? [];
  const details = useLineProductDetails(rawRows.flatMap((row) => (row.cart_item?.product_id ? [row.cart_item] : [])));
  // Angular (patchStoreNames): the seller name from the product details wins.
  const rows = rawRows.map((row) => {
    const storeName = row.cart_item && details.get(Number(row.cart_item.product_id))?.store_name;
    return storeName && row.cart_item ? { ...row, cart_item: { ...row.cart_item, store_name: storeName } } : row;
  });
  const strikes = data ? strikePrices({ ...data, rows }, details) : new Map<number, string>();
  const cartIdOf = (row: CartRow) => row.cart_item?.cart_id || row.id;
  const pendingCartId =
    (actions.remove.isPending && actions.remove.variables) ||
    (actions.updateQuantity.isPending && actions.updateQuantity.variables?.cartId) ||
    (actions.moveToSaveForLater.isPending && actions.moveToSaveForLater.variables) ||
    (actions.setInCheckout.isPending && actions.setInCheckout.variables?.cartItemId) ||
    null;

  const toastResult = (fallback: string) => (response: ApiResponse) => void notify.toast(response.message || fallback, 'success');
  const toastError = (fallback: string) => (err: unknown) => void notify.error(errorMessage(err) || fallback);

  const remove = (row: CartRow) =>
    actions.remove.mutate(cartIdOf(row), {
      onSuccess: (response) => {
        // Last line of a product: its recurring choice no longer applies.
        const productId = row.cart_item?.product_id;
        if (productId && !rows.some((r) => r !== row && r.cart_item?.product_id === productId)) clearRecurring(productId);
        toastResult(t('Item removed'))(response);
      },
      onError: toastError(t('Failed to remove item')),
    });

  const continueToCheckout = () => setConfirmOpen(true);

  if (isPending) {
    return (
      <div className="grid min-h-[500px] place-items-center" role="status" aria-label={t('Loading...')}>
        <Spinner className="size-8 text-brand-orange" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="bs-container min-h-[500px] py-10 text-center">
        <p className="text-body">{errorMessage(error) || t('Unable to load cart')}</p>
        <Button variant="navy" className="mt-4" loading={isFetching} onClick={() => void refetch()}>
          <RotateCw className="size-4" aria-hidden />
          {t('Try again')}
        </Button>
      </div>
    );
  }

  return (
    <>
      <section className="min-h-[500px] pt-10 pb-20" aria-busy={isFetching}>
        <div className="bs-container">
          {rows.length > 0 ? (
            <div className="-mx-[15px] flex flex-wrap">
              <div className="w-full px-[15px] lg:w-2/3">
                <h1 className="pt-2 pb-[18px] text-base leading-5 font-semibold">{t('My Cart')}</h1>
                <ul className="space-y-2">
                  {rows.map((row) => (
                    <li key={row.id}>
                      {isCorrupted(row) ? (
                        <CorruptedLine row={row} busy={pendingCartId === cartIdOf(row)} onRemove={() => remove(row)} />
                      ) : (
                        <CartLine
                          row={row as CartRow & { cart_item: CartItem }}
                          strikePrice={strikes.get(row.id)}
                          busy={pendingCartId === cartIdOf(row) || pendingCartId === row.cart_item!.id}
                          onRemove={() => remove(row)}
                          onQuantity={(quantity) =>
                            actions.updateQuantity.mutate(
                              { cartId: cartIdOf(row), quantity, productId: row.cart_item!.product_id },
                              {
                                // Angular confirmed after the cart had reloaded.
                                onSuccess: () => void notify.toast(t('Product quantity updated successfully'), 'success'),
                                onError: toastError(t('Unable to update quantity')),
                              },
                            )
                          }
                          onToggleCheckout={() =>
                            actions.setInCheckout.mutate(
                              { cartItemId: row.cart_item!.id, checkout: !isInCheckout(row.cart_item!) },
                              { onSuccess: () => void notify.toast(t('Cart updated successfully'), 'success'), onError: toastError('') },
                            )
                          }
                          onSaveForLater={() =>
                            actions.moveToSaveForLater.mutate(cartIdOf(row), {
                              onSuccess: toastResult(t('Item moved to Save for Later')),
                              onError: toastError(t('Unable to save for later')),
                            })
                          }
                        />
                      )}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-[46px] w-full px-[15px] max-[480px]:mt-4 lg:w-1/3">
                <OrderSummary
                  ref={summaryRef}
                  totals={totals ?? {}}
                  theians={theians}
                  onCheckout={continueToCheckout}
                  productIds={rows.flatMap((row) => (row.cart_item?.product_id ? [Number(row.cart_item.product_id)] : []))}
                />
                <div className="mt-2.5 max-[480px]:hidden">
                  <button
                    type="button"
                    onClick={continueToCheckout}
                    className="w-full cursor-pointer rounded-[1.25px] bg-linear-to-t from-brand-orange-dark to-brand-orange-light px-[15px] py-2.5 text-[15px] font-semibold text-white hover:from-brand-orange hover:to-brand-orange"
                  >
                    {t('Continue to Checkout')}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            // Angular: .no-item-available
            <p className="bg-[#e2d7d7] text-center text-[34px] leading-tight">{t('Missing Cart items')}?</p>
          )}
        </div>
        {/* Angular rendered these rows inside the same section. */}
        <CartRails listProducts={data.listProducts} alsoViewed={data.alsoViewed} />
      </section>
      <CheckoutConfirmDialog
        open={confirmOpen}
        itemCount={rows.filter((row) => row.cart_item && !isCorrupted(row) && isInCheckout(row.cart_item)).length}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => {
          setConfirmOpen(false);
          router.push(ROUTES.checkoutAddress());
        }}
      />
      {/* Room for the phone's sticky "CONTINUE" bar. */}
      {rows.length > 0 && <div className="hidden h-20 max-[480px]:block" />}
    </>
  );
}
