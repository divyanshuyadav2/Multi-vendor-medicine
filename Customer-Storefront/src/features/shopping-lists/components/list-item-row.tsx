'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Star } from 'lucide-react';
import { LoaderOverlay } from '@/components/ui/loader-overlay';
import { ROUTES } from '@/config/routes';
import { useAddToCart } from '@/features/product/hooks';
import { storageImageUrl } from '@/features/products/utils';
import { useT } from '@/i18n/i18n-provider';
import { cn } from '@/lib/cn';
import { notify } from '@/lib/notify';
import type { ListItem } from '../types';
import { itemNotes, itemPrice, money, titleCase } from '../utils';
import { ItemImage } from './item-image';

const PRIORITY_STYLE: Record<string, string> = {
  low: 'border-[#a5d6a7] bg-[#e8f5e9] text-[#2e7d32]',
  medium: 'border-[#ffe082] bg-[#fff8e1] text-[#f57f17]',
  high: 'border-[#ef9a9a] bg-[#fce4ec] text-[#c62828]',
};

interface ListItemRowProps {
  item: ListItem;
  onEditNotes: () => void;
  /** Not given on the shared-list page (Angular left "Remove Item" unwired there). */
  onRemove?: () => void;
  onShowStore: (address: string) => void;
}

/** One product in a list (Angular: ItemComponent). */
export function ListItemRow({ item, onEditNotes, onRemove, onShowStore }: ListItemRowProps) {
  const t = useT();
  const addToCart = useAddToCart();
  const href = ROUTES.product(item.slug || String(item.product_id));
  const notes = itemNotes(item);
  const storeAddress = item.store?.store_address?.address_line_1 || null;
  const cost = itemPrice(item);

  const onAddToCart = () =>
    addToCart.mutate(
      {
        product_id: item.product_id,
        quantity: 1,
        // Angular sent the list price; the API applies the discount.
        price: Number(item.price) || 0,
        product_variants: 0,
        selected_attribute: [],
        has_any_recurrence: false,
      },
      // Angular showed nothing when the API refused.
      { onSuccess: () => void notify.toast(t('Item successfully added to cart')) },
    );

  return (
    <div className="flex min-w-0 flex-1 flex-wrap items-start justify-between gap-3 p-4 max-sm:py-3.5 max-sm:pr-3 max-sm:pl-1">
      {addToCart.isPending && <LoaderOverlay />}

      <div className="flex min-w-0 flex-1 items-start">
        <Link href={href} tabIndex={-1} aria-hidden className="mr-4 shrink-0 max-sm:mr-3">
          <ItemImage
            src={storageImageUrl(item.featured_image_name, item.featured_dir_name)}
            alt=""
            className="size-[100px] border-[#e8e8e8] bg-[#fafafa] p-0 max-sm:size-20"
          />
        </Link>

        <div className="min-w-0 flex-1">
          <p className="mb-1 text-[11px] text-[#999]">
            {t('Added')}: {item.added_at}
          </p>
          <Link href={href} className="block text-[15px] leading-[1.3] font-semibold wrap-anywhere text-header hover:text-brand-orange hover:no-underline">
            {item.product_name}
          </Link>

          <p className="mt-1 flex items-center">
            <span className="inline-flex items-center rounded-[10px] bg-[#1e90ff] py-0.5 pr-1 pl-1.5 text-xs font-medium text-white">
              {item.avg_rating}
              <Star className="ml-[5px] size-[11px] fill-current" aria-hidden />
            </span>
            <span className="ml-1 text-xs text-[#888]">({item.total_review})</span>
          </p>

          <div className="mt-2 text-[13px]">
            <strong>{t('Sold By')}:</strong>
            <span className="group/store relative ml-1 inline-block">
              <button type="button" className="cursor-pointer text-[13px] text-[#346186]">
                {titleCase(item.store_name)}
              </button>
              {/* Angular showed the store card only when the store has an address. */}
              {storeAddress && (
                <span className="absolute top-0 left-1/2 z-[11] hidden w-[min(320px,calc(100vw-32px))] -translate-x-1/2 pt-[22px] group-focus-within/store:block group-hover/store:block">
                  <span className="relative block rounded border border-[#007bff75] bg-white shadow-[0_4px_12px_rgba(0,0,0,0.15)] before:absolute before:-top-2 before:left-[40%] before:z-[1] before:size-[15px] before:rotate-[-135deg] before:border-r before:border-b before:border-[#dbdbdb] before:bg-white">
                    <ul className="relative z-[2]">
                      <li className="relative min-h-[25px] border-b border-[#f0f0f0] py-2.5 pr-2.5 pl-[42px]">
                        <Image src="/images/shopping-list/pin.png" alt="" width={22} height={22} className="absolute top-2.5 left-2.5 size-[22px]" />
                        {storeAddress}
                      </li>
                      <li className="relative min-h-[25px] border-b border-[#f0f0f0] py-2.5 pr-2.5 pl-[42px]">
                        <Image src="/images/shopping-list/phone-call.png" alt="" width={22} height={22} className="absolute top-2.5 left-2.5 size-[22px]" />
                        {item.store?.mobile}
                      </li>
                      <li className="py-2.5 pr-2.5 pl-[42px]">
                        <button type="button" onClick={() => onShowStore(storeAddress)} className="cursor-pointer font-semibold text-[#346186]">
                          {t('See Store on Map')}
                        </button>
                      </li>
                    </ul>
                  </span>
                </span>
              )}
            </span>
          </div>

          <p className="mt-2">
            <span className="mr-2 text-base font-bold text-[#b12704]">{money(cost.final)}</span>
            {cost.hasDiscount && <span className="text-[13px] text-[#999] line-through">{money(cost.original)}</span>}
          </p>

          {(notes.priority !== null || notes.needs !== null || notes.has !== null || notes.comment !== null) && (
            <div className="mt-2 space-y-1.5">
              <div className="flex flex-wrap gap-1.5">
                {notes.priority !== null && (
                  <span
                    className={cn(
                      'rounded-full border px-2 py-px text-[11px] font-semibold',
                      PRIORITY_STYLE[notes.priority.toLowerCase()] ?? 'border-[#c5cae9] bg-[#f0f4ff] text-[#3949ab]',
                    )}
                  >
                    {t('Priority')}: {t(notes.priority)}
                  </span>
                )}
                {notes.needs !== null && (
                  <span className="rounded-full border border-[#c5cae9] bg-[#f0f4ff] px-2 py-px text-[11px] text-[#3949ab]">
                    {t('Need')}: <strong>{notes.needs}</strong>
                  </span>
                )}
                {notes.has !== null && (
                  <span className="rounded-full border border-[#c5cae9] bg-[#f0f4ff] px-2 py-px text-[11px] text-[#3949ab]">
                    {t('Has')}: <strong>{notes.has}</strong>
                  </span>
                )}
              </div>
              {notes.comment !== null && (
                <p className="flex items-start gap-1.5 text-xs leading-snug text-body" title={t('Comment')}>
                  <svg
                    viewBox="0 0 24 24"
                    className="mt-px size-3.5 shrink-0 text-[#888]"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2}
                    aria-label={t('Comment')}
                  >
                    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                  </svg>
                  <span className="min-w-0 wrap-anywhere">{notes.comment}</span>
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="flex w-full flex-col gap-1.5 sm:w-[170px]">
        <Link
          href={ROUTES.seeMoreOptions(item.product_id)}
          className="mb-2 rounded border border-[#bebebe] bg-[#f1f1f1] px-3 py-[7px] text-center text-[13px] font-semibold text-text hover:text-text hover:no-underline"
        >
          {t('See More Options')}
        </Link>
        <button
          type="button"
          onClick={onAddToCart}
          className="mb-2 cursor-pointer rounded bg-linear-to-t from-brand-orange-dark to-brand-orange-light px-3 py-[7px] text-[13px] font-semibold text-white hover:from-brand-orange hover:to-brand-orange"
        >
          {t('Add To Cart')}
        </button>
        <button type="button" onClick={onEditNotes} className="cursor-pointer py-1 text-center text-xs text-[#346186] hover:underline">
          {t('Add Comment, Quantity & Priority')}
        </button>
        {onRemove && (
          <button type="button" onClick={onRemove} className="cursor-pointer py-1 text-center text-xs text-[#be0000] hover:text-[#8b0000] hover:underline">
            {t('Remove Item')}
          </button>
        )}
      </div>
    </div>
  );
}
