'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useQueryClient } from '@tanstack/react-query';
import { Bookmark, ImageOff, Trash2 } from 'lucide-react';
import { ROUTES } from '@/config/routes';
import { RecurringUpgrade } from '@/features/cart/components/cart-line';
import { useCartActions } from '@/features/cart/hooks';
import { cartItemImage, cartItemSlug, displayPrice, itemAttributes } from '@/features/cart/utils';
import { formatPrice } from '@/features/products/utils';
import { useRecurringStore } from '@/features/recurring/store';
import { applyDiscount } from '@/features/recurring/utils';
import { useT } from '@/i18n/i18n-provider';
import { apiMessage, errorMessage } from '@/lib/api/types';
import { cn } from '@/lib/cn';
import { titleCase } from '@/lib/format';
import { notify } from '@/lib/notify';
import { checkoutKeys } from '../hooks';
import type { CheckoutLine } from '../types';

function Line({
  item,
  busy,
  onQuantity,
  onSaveForLater,
  onRemove,
}: {
  item: CheckoutLine;
  busy: boolean;
  onQuantity: (quantity: number) => void;
  onSaveForLater: () => void;
  onRemove: () => void;
}) {
  const t = useT();
  const [failed, setFailed] = useState(false);
  const selection = useRecurringStore((state) => state.selections[item.product_id]);
  const image = cartItemImage(item);
  const href = ROUTES.product(item.slug || cartItemSlug(item));
  const quantity = Number(item.quantity) || 1;
  // Angular checkout: min_quantity || 1 and max_quantity || 99 (a max of 1 stays 1).
  const min = Number(item.min_quantity) || 1;
  const max = Math.max(min, Number(item.max_quantity) || 99);
  const unit = Number(displayPrice(item)) || 0;
  const original = Number(item.original_price || item.price) || 0;
  // Angular: a recurring line is charged the first-order price of the original price.
  const lineTotal = selection ? applyDiscount(original, { value: selection.first_order_value, type: selection.first_order_type }) * quantity : unit * quantity;
  const strike = original * quantity;

  const step = (next: number) => {
    if (next < min) return void notify.toast(`${t('Minimum quantity for this product is')} ${min}. ${t("You can't go lower.")}`, 'warning');
    if (next > max) return void notify.toast(`${t('Maximum quantity for this product is')} ${max}. ${t("You can't add more.")}`, 'warning');
    onQuantity(next);
  };
  // Angular: .cs-item — image + details on the left; price, quantity pill, Save for Later and remove on the right.
  const qtyButton = 'grid size-7 cursor-pointer place-items-center text-sm text-[#555] disabled:cursor-not-allowed';

  return (
    <li className="border-b border-[#f0f0f0] px-[18px] py-3.5 last:border-b-0">
      <div className="flex gap-3">
        <Link href={href} title={item.product_name} className="relative size-[62px] shrink-0 overflow-hidden rounded-md border border-[#ebebeb] bg-[#fafafa]">
          {image && !failed ? (
            <Image src={image} alt={item.product_name} fill sizes="62px" className="object-contain" onError={() => setFailed(true)} />
          ) : (
            <span className="grid size-full place-items-center text-neutral-300">
              <ImageOff className="size-6" aria-hidden />
            </span>
          )}
        </Link>
        <div className="min-w-0 flex-1">
          <Link href={href} className="mb-0.5 block truncate text-[13px] leading-[18.2px] font-semibold text-[#1a1a2e] hover:underline">
            {titleCase(item.product_name)}
          </Link>
          {item.store_name && (
            <p className="mb-0.5 text-[11px] text-[#999]">
              {t('Sold by')}: {item.store_name}
            </p>
          )}
          {itemAttributes(item).length > 0 && (
            <p className="flex flex-wrap gap-1">
              {itemAttributes(item).map((attribute) => (
                <span
                  key={`${attribute.attribute_name}-${attribute.attribute_value_name}`}
                  className="rounded-[20px] border border-[#e0e0ea] bg-[#f0f0f5] px-2 py-0.5 text-[10px] leading-[15px] font-medium text-[#555]"
                >
                  {attribute.attribute_name && <span className="font-normal text-[#888]">{attribute.attribute_name}: </span>}
                  {attribute.attribute_value_name}
                </span>
              ))}
            </p>
          )}
          <p className="mt-1 text-xs text-[#666]">
            {formatPrice(displayPrice(item))} <span className="text-[11px] text-[#aaa]">{t('each')}</span>
          </p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1.5">
          <p className="text-right">
            <span className="block text-sm font-bold text-[#1a1a2e]">₹{lineTotal.toFixed(2)}</span>
            {(strike > lineTotal + 0.001 || selection) && <span className="block text-[11px] text-[#bbb] line-through">₹{strike.toFixed(2)}</span>}
          </p>
          <span className="flex h-[30px] items-center rounded-[20px] border border-[#ddd] bg-white">
            <button
              type="button"
              disabled={busy}
              onClick={() => step(quantity - 1)}
              aria-label={t('Decrease quantity')}
              className={cn(qtyButton, quantity <= min && 'opacity-40')}
            >
              −
            </button>
            <span className="grid h-7 w-7 place-items-center border-x border-[#ddd] text-[13px] font-semibold text-[#333]" aria-live="polite">
              {quantity}
            </span>
            <button
              type="button"
              disabled={busy}
              onClick={() => step(quantity + 1)}
              aria-label={t('Increase quantity')}
              className={cn(qtyButton, quantity >= max && 'opacity-40')}
            >
              +
            </button>
          </span>
          <button
            type="button"
            disabled={busy}
            onClick={onSaveForLater}
            className="flex cursor-pointer items-center gap-1 rounded-[20px] border border-[#e0e0ea] px-2.5 py-[3px] text-[11px] font-medium text-[#555] hover:border-[#c8c8d8] disabled:opacity-60"
          >
            <Bookmark className="size-3" aria-hidden />
            {t('Save for Later')}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onRemove}
            aria-label={`${t('Remove')}: ${titleCase(item.product_name)}`}
            className="cursor-pointer p-0.5 text-[#ccc] hover:text-danger"
          >
            <Trash2 className="size-3.5" aria-hidden />
          </button>
        </div>
      </div>
      {!!item.has_any_recurrence && <RecurringUpgrade item={item} variant="checkout" className="ml-[74px] max-sm:ml-0" />}
    </li>
  );
}

/** "Cart Summary" on the checkout page (Angular: .cart-summary-section). */
export function CheckoutLines({ lines }: { lines: CheckoutLine[] }) {
  const t = useT();
  const queryClient = useQueryClient();
  const actions = useCartActions();
  const clearRecurring = useRecurringStore((state) => state.clear);
  const refresh = () => void queryClient.invalidateQueries({ queryKey: checkoutKeys.all });
  const cartIdOf = (item: CheckoutLine) => Number(item.cart_id || item.id);
  const busyId =
    (actions.updateQuantity.isPending && actions.updateQuantity.variables?.cartId) ||
    (actions.remove.isPending && actions.remove.variables) ||
    (actions.moveToSaveForLater.isPending && actions.moveToSaveForLater.variables) ||
    null;

  return (
    <section className="mt-5 overflow-hidden rounded-[10px] border border-[#e8e8e8] bg-white" aria-labelledby="cart-summary-title">
      <h2 id="cart-summary-title" className="border-b border-[#f0f0f0] bg-[#fafafa] px-[18px] py-3.5 text-sm font-bold text-[#1a1a2e]">
        {t('Cart Summary')}{' '}
        <span className="text-[13px] font-normal text-[#888]">
          ({lines.length} {t('items')})
        </span>
      </h2>
      {lines.length ? (
        <ul>
          {lines.map((item) => (
            <Line
              key={item.id}
              item={item}
              busy={busyId === cartIdOf(item)}
              onQuantity={(quantity) =>
                actions.updateQuantity.mutate(
                  { cartId: cartIdOf(item), quantity, productId: item.product_id },
                  {
                    onSuccess: () => {
                      refresh();
                      void notify.toast(t('Product quantity updated successfully'), 'success');
                    },
                    onError: (error) => void notify.error(errorMessage(error) || t('Unable to update quantity')),
                  },
                )
              }
              onSaveForLater={() =>
                actions.moveToSaveForLater.mutate(cartIdOf(item), {
                  onSuccess: (response) => {
                    refresh();
                    void notify.toast(response.message || t('Item moved to Save for Later'), 'success');
                  },
                  onError: (error) => void notify.error(apiMessage(error, t('Unable to save for later'))),
                })
              }
              onRemove={() =>
                actions.remove.mutate(cartIdOf(item), {
                  onSuccess: (response) => {
                    if (!lines.some((other) => other !== item && other.product_id === item.product_id)) clearRecurring(item.product_id);
                    refresh();
                    void notify.toast(response.message || t('Item removed'), 'success');
                  },
                  onError: (error) => void notify.error(apiMessage(error, t('Failed to remove item'))),
                })
              }
            />
          ))}
        </ul>
      ) : (
        <p className="px-4 py-8 text-center text-sm text-body">{t('Your cart is empty')}</p>
      )}
    </section>
  );
}
