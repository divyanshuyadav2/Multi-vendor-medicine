'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { ImageOff } from 'lucide-react';
import { Spinner } from '@/components/ui/spinner';
import { ROUTES } from '@/config/routes';
import { useSession } from '@/features/auth/session-provider';
import { formatPrice, parseListIds } from '@/features/products/utils';
import { offerForProduct, recurringApi } from '@/features/recurring/api';
import { useRecurringStore } from '@/features/recurring/store';
import { recurringSavingsText, selectionFor } from '@/features/recurring/utils';
import { SaveToListDialog } from '@/features/shopping-lists/components/save-to-list-dialog';
import { useT } from '@/i18n/i18n-provider';
import { cn } from '@/lib/cn';
import { titleCase } from '@/lib/format';
import { notify } from '@/lib/notify';
import type { CartItem, CartRow } from '../types';
import { cartItemImage, cartItemSlug, displayPrice, isInCheckout, itemAttributes, quantityRange } from '../utils';

interface CartLineProps {
  row: CartRow & { cart_item: CartItem };
  strikePrice?: string;
  busy: boolean;
  onRemove: () => void;
  onQuantity: (quantity: number) => void;
  onToggleCheckout: () => void;
  onSaveForLater: () => void;
}

const stepButton =
  'grid w-[30%] cursor-pointer place-items-center border border-[#adb1b8] border-b-[#8d9096] bg-linear-to-b from-[#f7f8fa] to-[#e7e9ec] text-[22px] leading-none font-light disabled:cursor-not-allowed disabled:opacity-40';

/** Tooltip next to the checkout's recurring checkbox (Angular: .cs-rec-info-btn, which hard-coded "5%"). */
const RECURRING_INFO =
  'Get a discount on every recurring order. If other discounts are available for your item, the highest discount will apply. You can skip a delivery or cancel your recurrence anytime.';

/** "Program Recurring Purchase" box (Angular: .item-recurring-box). */
export function RecurringUpgrade({
  item,
  label = 'Program Recurring Purchase',
  className,
  variant = 'cart',
}: {
  item: CartItem;
  label?: string;
  className?: string;
  /** Checkout uses Angular's smaller .cs-recurring layout with an info tooltip. */
  variant?: 'cart' | 'checkout';
}) {
  const t = useT();
  const selection = useRecurringStore((state) => state.selections[item.product_id]);
  const select = useRecurringStore((state) => state.select);
  const clear = useRecurringStore((state) => state.clear);
  const [enabled, setEnabled] = useState(Boolean(selection));
  const offers = useQuery({
    queryKey: ['product', 'recurring-offers', item.product_id],
    queryFn: () => recurringApi.byProducts([item.product_id]),
    enabled,
    staleTime: 5 * 60_000,
  });
  const offer = offers.data ? offerForProduct(offers.data, item.product_id) : undefined;
  const product = {
    product_id: item.product_id,
    product_name: item.product_name,
    store_id: item.store_id,
    store_name: item.sold_by || item.store_name || 'Vendor',
  };

  // Angular unticked the box when the offer failed to load.
  const failed = enabled && offers.isError;
  const checked = enabled && !failed;
  const toggle = (next: boolean) => {
    setEnabled(next);
    if (next && offers.isError) void offers.refetch();
    if (!next) clear(item.product_id);
  };

  const noOffer = enabled && offers.isSuccess && !offer;
  // The first plan is chosen once the offer loads (as in Angular), and a missing offer is announced.
  useEffect(() => {
    if (enabled && offer && !selection && offer.plans[0]) select(selectionFor(offer, offer.plans[0], product));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- product is derived from `item`
  }, [enabled, offer, selection, select, item]);
  useEffect(() => {
    if (noOffer) void notify.toast(t('No recurring offer available for this product'), 'info');
  }, [noOffer, t]);
  useEffect(() => {
    if (failed) void notify.toast(t('Failed to load recurring offer'), 'error');
  }, [failed, t]);

  if (variant === 'checkout') {
    return (
      <div className={cn('mt-2 rounded-md border border-[#e4e4f0] bg-[#f8f8fc] px-3 py-2', className)}>
        <label className="flex cursor-pointer items-center gap-2">
          <input type="checkbox" checked={checked} onChange={(event) => toggle(event.target.checked)} className="size-3.5 shrink-0 accent-brand-orange" />
          <span className="text-xs leading-5 text-[#333]">{t(label)}</span>
          <span
            className="group relative inline-flex size-4 shrink-0 items-center justify-center text-sm text-brand-orange"
            tabIndex={0}
            aria-label={t(RECURRING_INFO)}
          >
            ⓘ
            <span
              role="tooltip"
              className="pointer-events-none absolute bottom-[calc(100%+6px)] left-1/2 z-[100] hidden w-[200px] -translate-x-1/2 rounded-md bg-[#333] px-2.5 py-[7px] text-[11px] leading-normal font-normal text-white shadow-[0_2px_8px_rgba(0,0,0,0.18)] group-hover:block group-focus:block"
            >
              {t(RECURRING_INFO)}
            </span>
          </span>
        </label>
        {checked &&
          (offers.isPending ? (
            <p className="mt-[3px] ml-[22px] text-[11px] text-[#aaa]">{t('Loading...')}</p>
          ) : offer ? (
            <>
              <p className="mt-[3px] mb-1.5 ml-[22px] text-[11px] text-[#777]">{recurringSavingsText(t, offer.firstOrder, offer.recurring)}</p>
              <select
                value={selection?.recurrence_id ?? ''}
                aria-label={t('Purchase')}
                onChange={(event) => {
                  const plan = offer.plans.find((p) => p.id === Number(event.target.value));
                  if (plan) select(selectionFor(offer, plan, product));
                }}
                className="mt-[5px] ml-[22px] block cursor-pointer rounded border border-[#ddd] bg-white px-2 py-1 text-xs text-[#333] focus:border-brand-orange focus:outline-none"
              >
                {offer.plans.map((plan) => (
                  <option key={plan.id} value={plan.id}>
                    {t(plan.title)}
                  </option>
                ))}
              </select>
            </>
          ) : (
            <p className="mt-[3px] ml-[22px] text-[11px] text-[#aaa]">{t('No recurring offer available.')}</p>
          ))}
      </div>
    );
  }

  return (
    <div className={cn('mt-2.5 mb-5 w-full rounded border border-[#e8e8e8] bg-[#fafafa] p-2.5', className)}>
      <label className="flex cursor-pointer items-center gap-2 text-[13px] font-semibold">
        <input type="checkbox" checked={checked} onChange={(event) => toggle(event.target.checked)} />
        {t(label)}
      </label>
      {checked && (
        <div className="mt-2 flex flex-col gap-1.5 text-xs">
          {offers.isPending ? (
            <p className="text-[#888]">{t('Loading recurring offer...')}</p>
          ) : offers.isError ? (
            <p className="text-[#888]">{t('Failed to load recurring offer')}</p>
          ) : offer ? (
            <>
              <p className="font-semibold text-brand-orange">{offer.name}</p>
              <p>{recurringSavingsText(t, offer.firstOrder, offer.recurring)}</p>
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-medium">{t('Purchase')}</span>
                <select
                  value={selection?.recurrence_id ?? ''}
                  onChange={(event) => {
                    const plan = offer.plans.find((p) => p.id === Number(event.target.value));
                    if (plan) select(selectionFor(offer, plan, product));
                  }}
                  className="max-w-[220px] rounded-[3px] border border-[#ccc] bg-white px-2 py-1.5 text-[13px]"
                >
                  {offer.plans.map((plan) => (
                    <option key={plan.id} value={plan.id}>
                      {t(plan.title)}
                    </option>
                  ))}
                </select>
              </label>
            </>
          ) : (
            <p className="text-[#888]">{t('No recurring offer for this product.')}</p>
          )}
        </div>
      )}
    </div>
  );
}

/** One cart line (Angular: .itemContainer-base-item). */
export function CartLine({ row, strikePrice, busy, onRemove, onQuantity, onToggleCheckout, onSaveForLater }: CartLineProps) {
  const t = useT();
  const router = useRouter();
  const pathname = usePathname();
  const { session } = useSession();
  const item = row.cart_item;
  const image = cartItemImage(item);
  const [imageFailed, setImageFailed] = useState(false);
  const [listIds, setListIds] = useState(() => parseListIds(item.added_shopping_list_ids));
  const [listOpen, setListOpen] = useState(false);
  const { min, max } = quantityRange(item);
  const quantity = Number(item.quantity) || min;
  const [draft, setDraft] = useState<string | null>(null);
  const href = ROUTES.product(cartItemSlug(item));
  const store = item.store_name || item.sold_by;

  const change = (next: number) => {
    if (next < min) return void notify.toast(`${t('Minimum quantity for this product is')} ${min}. ${t("You can't go lower.")}`, 'warning');
    if (next > max) return void notify.toast(`${t('Maximum quantity for this product is')} ${max}. ${t("You can't add more.")}`, 'warning');
    if (next !== quantity) onQuantity(next);
  };
  const commitDraft = () => {
    if (draft === null) return;
    const typed = Number.parseInt(draft, 10);
    setDraft(null);
    if (Number.isNaN(typed)) return;
    // Out-of-range values are clamped after the warning, as in Angular.
    if (typed < min || typed > max) change(typed);
    const clamped = Math.min(max, Math.max(min, typed));
    if (clamped !== quantity) onQuantity(clamped);
  };

  const onHeart = () => {
    if (!session) {
      void notify.toast(t('Please sign in to access Shopping Lists'), 'info');
      router.push(`${ROUTES.login}?returnUrl=${encodeURIComponent(pathname)}`);
      return;
    }
    setListOpen(true);
  };

  return (
    <article className="relative rounded border border-[#eaeaec] bg-white px-3 pt-3 text-sm">
      <div className="absolute">
        <input
          type="checkbox"
          checked={isInCheckout(item)}
          onChange={onToggleCheckout}
          aria-label={`${t('Include in checkout')}: ${titleCase(item.product_name)}`}
          className="absolute top-0 left-0 z-[2] size-5 cursor-pointer"
        />
        <div className="relative h-[148px] w-[111px]">
          <Link href={href} tabIndex={-1} aria-hidden className="relative block size-full">
            {image && !imageFailed ? (
              <Image src={image} alt="" fill sizes="111px" className="object-contain object-top" onError={() => setImageFailed(true)} />
            ) : (
              <span className="grid size-full place-items-center text-neutral-300">
                <ImageOff className="size-8" />
              </span>
            )}
          </Link>
          <button
            type="button"
            onClick={onHeart}
            aria-label={listIds.length ? t('Saved to a shopping list') : t('Add to shopping list')}
            aria-pressed={listIds.length > 0}
            className="absolute top-0 right-0 z-[1] inline-flex cursor-pointer px-1.5 py-px"
          >
            <svg width="28" height="28" viewBox="0 0 20 16" aria-hidden className={listIds.length ? 'fill-[#ff4343]' : 'fill-black opacity-20'}>
              <path
                d="M8.695 16.682C4.06 12.382 1 9.536 1 6.065 1 3.219 3.178 1 5.95 1c1.566 0 3.069.746 4.05 1.915C10.981 1.745 12.484 1 14.05 1 16.822 1 19 3.22 19 6.065c0 3.471-3.06 6.316-7.695 10.617L10 17.897l-1.305-1.215z"
                stroke="#FFF"
                fillRule="evenodd"
                opacity=".9"
              />
            </svg>
          </button>
        </div>
      </div>

      <div className="relative ml-[111px] min-h-[148px] pl-3">
        <div className="mr-1.5 min-h-[97px] pr-24 max-[480px]:pr-[62px]">
          <Link href={href} className="block text-base leading-4 break-words text-[#3a6488] hover:underline">
            {titleCase(item.product_name)}
          </Link>
          {store && (
            <p className="mt-1 mb-2 truncate text-[#6d6e71]">
              <span className="font-medium text-[#0f1111]">{t('Sold By')} </span>: <span className="text-[#3a6488]">{store}</span>
            </p>
          )}
          {itemAttributes(item).length > 0 && (
            <p className="mb-2 flex flex-wrap gap-x-2.5 text-[#6d6e71]">
              {itemAttributes(item).map((attribute) => (
                <span key={`${attribute.attribute_name}-${attribute.attribute_value_name}`} className="truncate">
                  <span className="font-medium text-[#0f1111]">{attribute.attribute_name}</span>:{' '}
                  <span className="text-[#3a6488]">{attribute.attribute_value_name}</span>
                </span>
              ))}
            </p>
          )}
          <div className="mt-2 mb-1 max-w-[280px]">
            <p className="mb-1.5 font-medium text-[#0f1111]">{t('Quantity')}</p>
            <div className="flex items-stretch gap-2.5 max-[480px]:flex-wrap">
              <div className="flex h-9 max-w-[150px] min-w-[120px] flex-auto max-[480px]:h-10">
                <button
                  type="button"
                  onClick={() => change(quantity - 1)}
                  disabled={busy}
                  aria-label={t('Decrease quantity')}
                  title={quantity <= min ? `${t('Minimum quantity is')} ${min}` : undefined}
                  className={cn(stepButton, 'rounded-l-[3px]', quantity <= min && 'opacity-40')}
                >
                  -
                </button>
                <input
                  type="number"
                  aria-label={t('Quantity')}
                  value={draft ?? quantity}
                  disabled={busy}
                  onChange={(event) => setDraft(event.target.value)}
                  onBlur={commitDraft}
                  onKeyDown={(event) => event.key === 'Enter' && commitDraft()}
                  className="w-[40%] [appearance:textfield] border-y border-[#adb1b8] border-b-[#8d9096] text-center [&::-webkit-inner-spin-button]:appearance-none"
                />
                <button
                  type="button"
                  onClick={() => change(quantity + 1)}
                  disabled={busy}
                  aria-label={t('Increase quantity')}
                  title={quantity >= max ? `${t('Maximum quantity is')} ${max}` : undefined}
                  className={cn(stepButton, 'rounded-r-[3px]', quantity >= max && 'opacity-40')}
                >
                  +
                </button>
              </div>
              <button
                type="button"
                onClick={onSaveForLater}
                disabled={busy}
                className="inline-flex h-9 shrink-0 cursor-pointer items-center rounded-[3px] border border-[#adb1b8] bg-linear-to-b from-[#f7f8fa] to-[#e7e9ec] px-3 text-xs font-semibold whitespace-nowrap text-[#0f1111] hover:border-[#8d9096] hover:from-[#eef1f4] hover:to-[#dde1e6]"
              >
                {t('Save for Later')}
              </button>
            </div>
          </div>
        </div>

        <div className="absolute top-2.5 right-3 text-right">
          <div className="relative font-semibold text-[#282c3f]">
            {formatPrice(displayPrice(item))}
            <button
              type="button"
              onClick={onRemove}
              disabled={busy}
              aria-label={`${t('Remove')}: ${titleCase(item.product_name)}`}
              className="absolute -top-[28px] -right-[27px] z-[1] cursor-pointer transition-transform hover:scale-[1.4]"
            >
              {busy ? <Spinner className="size-5 text-body" /> : <Image src="/images/icons/CrossIcon.svg" alt="" width={24} height={27} />}
            </button>
          </div>
          {strikePrice && <p className="text-[#94969f] line-through">{formatPrice(strikePrice)}</p>}
        </div>

        {!!(item.has_any_recurrence || row.has_any_recurrence) && <RecurringUpgrade item={item} className="mr-1.5 w-auto" />}
      </div>

      {listOpen && <SaveToListDialog open onClose={() => setListOpen(false)} productId={item.product_id} listIds={listIds} onListIdsChange={setListIds} />}
    </article>
  );
}

/** A row whose product no longer exists (Angular: corrupted cart item). */
export function CorruptedLine({ row, busy, onRemove }: { row: CartRow; busy: boolean; onRemove: () => void }) {
  const t = useT();
  return (
    <article className="flex items-center justify-between gap-4 rounded border border-[#f16565] bg-[#fff6f6] p-4 text-sm">
      <div>
        <strong>{t('Unavailable item')}</strong>
        <p className="mt-1 text-[#555]">{t('This cart item is corrupted. Remove it to continue.')}</p>
        <p className="text-xs text-[#888]">
          {t('Cart')} #{row.id}
        </p>
      </div>
      <button
        type="button"
        onClick={onRemove}
        disabled={busy}
        className="cursor-pointer rounded-[1.25px] bg-linear-to-t from-brand-orange-dark to-brand-orange-light px-[15px] py-2.5 text-[15px] font-semibold whitespace-nowrap text-white"
      >
        {t('Remove')}
      </button>
    </article>
  );
}
