'use client';

import type { RefObject } from 'react';
import { useRecurringStore } from '@/features/recurring/store';
import { formatDiscount, recurringSavingsText } from '@/features/recurring/utils';
import { useT } from '@/i18n/i18n-provider';
import { cn } from '@/lib/cn';
import { useTheiansStore } from '../theians-store';
import type { CartTotals } from '../types';

/** "₹" + value as the API sent it (Angular printed totals unformatted). */
const money = (value: string | number | null | undefined) => `₹${value ?? '0.00'}`;
/** Tax amounts always with two decimals ("₹42.8" -> "₹42.80"). */
const money2 = (value: string | number | null | undefined) => {
  const amount = Number(value);
  return Number.isFinite(amount) ? `₹${amount.toFixed(2)}` : money(value);
};
const points = (value: number) => new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 }).format(value);

/** Right-hand "Order Details" card (Angular: .add-crt-right). */
export function OrderSummary({
  totals,
  theians,
  onCheckout,
  ref,
  stickyLabel = 'CONTINUE',
  showTaxPercent = false,
  compact = false,
  productIds,
}: {
  totals: CartTotals;
  theians: number;
  onCheckout: () => void;
  ref: RefObject<HTMLDivElement | null>;
  /** Phone sticky button text. */
  stickyLabel?: string;
  /** Checkout shows "Estimated taxes (5%)". */
  showTaxPercent?: boolean;
  /** Checkout's smaller rows and lighter title (Angular checkout styles). */
  compact?: boolean;
  /** Products on this page; recurring choices for anything else aren't listed (Angular). */
  productIds?: number[];
}) {
  const t = useT();
  const used = useTheiansStore((state) => state.amount);
  const setUsed = useTheiansStore((state) => state.setAmount);
  const selections = useRecurringStore((state) => state.selections);
  const recurring = Object.values(selections).filter((selection) => !productIds || productIds.includes(Number(selection.product_id)));
  const maxUsable = Math.max(0, Math.min(theians, Number(totals.sub_total) || 0));
  const using = Math.min(used, maxUsable);
  const total = Math.max(0, (Number(totals.estimated_total) || 0) - using).toFixed(2);
  const setUsing = (value: number) => setUsed(Math.min(maxUsable, Math.max(0, Number.isFinite(value) ? value : 0)));
  const row = 'py-px text-[15px] leading-5 font-medium tracking-[0.5px]';
  const rates = (totals.tax_breakdown ?? []).map((tax) => Number(tax.tax_percentage)).filter((rate) => rate > 0);
  const taxPercent = rates.length ? Math.round((rates.reduce((sum, rate) => sum + rate, 0) / rates.length) * 100) / 100 : totals.estimated_taxes_in_percentage;
  const smallRow = compact ? 'py-px text-xs leading-5 font-medium tracking-[0.5px]' : row;

  return (
    <div ref={ref} className="scroll-mt-24 rounded-[3px] max-[769px]:scroll-mt-40 border border-[#e4e4e4] shadow-[0_0_4px_1px_#f5f5f5]">
      <h2 className={cn('border-b border-[#e0dfdf] p-2.5 tracking-[0.5px]', compact ? 'text-base/7 font-medium' : 'text-sm/7 font-semibold')}>
        {t('Order Details')}
      </h2>
      <div className="p-2.5">
        <p className={`flex justify-between ${smallRow}`}>
          <span>
            {t('Subtotal')} ({totals.items_quantity ?? 0} {t('Items')})
          </span>
          <span>{money(totals.sub_total)}</span>
        </p>
        <p className={`flex justify-between ${smallRow}`}>
          <span>{t('Delivery')}</span>
          <span>{totals.delivery ?? ''}</span>
        </p>
        <p className={`flex justify-between ${smallRow}`}>
          <span>{t('Discounts')}</span>
          <span>{money(totals.discounts)}</span>
        </p>
        <div>
          <p className={`flex justify-between ${row}`}>
            <span>
              {t('Estimated taxes')}
              {showTaxPercent && taxPercent ? ` (${taxPercent}%)` : ''}
            </span>
            <span>{money2(totals.tax_value)}</span>
          </p>
          {totals.tax_breakdown?.map((tax, i) => (
            <div key={`${tax.product_name}-${i}`} className="mt-1.5 rounded-sm border-l-[3px] border-[#e0e0e0] bg-[#f9f9f9] px-2 py-1.5">
              <p className="flex justify-between text-xs leading-5 font-medium text-[#333]">
                <span className="max-w-[70%] truncate">{tax.product_name}</span>
                <span className="font-semibold text-[#282c3f]">{money2(tax.tax_amount)}</span>
              </p>
              <p className="mt-0.5 text-[11px] leading-5 text-[#888]">
                {tax.tax_percentage}% {t('tax rate')}
              </p>
            </div>
          ))}
        </div>
      </div>

      <div className="mx-2.5 mb-3 rounded border border-[#e4e4e4] bg-[#fafafa] p-3">
        <p className="mb-2 flex items-center justify-between text-[13px] leading-5">
          <strong>{t('Use Theians')}</strong>
          <span className="font-semibold text-brand-orange">
            {t('Available')}: {points(theians)}
          </span>
        </p>
        {theians <= 0 ? (
          <p className="pb-[15px] text-xs leading-[22px] text-[#888]">{t('You have no Theians yet. Earn Theians with purchases.')}</p>
        ) : (
          <>
            <p className="mb-2 flex justify-between text-xs text-[#555]">
              <span>
                {t('Max you can use')}: {points(maxUsable)}
              </span>
              <span>
                {t('Using')}: <strong>{points(using)}</strong>
              </span>
            </p>
            <input
              type="range"
              min={0}
              max={maxUsable}
              step={1}
              value={using}
              onChange={(event) => setUsing(Number(event.target.value))}
              aria-label={t('Use Theians')}
              className="mt-1.5 mb-2.5 w-full cursor-pointer accent-brand-orange"
            />
            <label className="flex items-center justify-between gap-2.5 text-xs">
              {t('Custom amount')}
              <input
                type="number"
                min={0}
                max={maxUsable}
                step={1}
                value={using}
                onChange={(event) => setUsing(Number(event.target.value))}
                className="w-[90px] rounded-[3px] border border-[#ccc] px-2 py-1 text-[13px]"
              />
            </label>
          </>
        )}
        <p className="mt-2.5 flex justify-between border-t border-dashed border-[#ddd] pt-2 text-[13px] leading-5">
          <span>{t('Theians Used')}</span>
          <strong>₹{using.toFixed(2)}</strong>
        </p>
      </div>

      {recurring.length > 0 && (
        <div className="mx-2.5 mb-3 rounded border border-[#e4e4e4] bg-[#fafafa] p-3">
          <p className="mb-2 text-[13px]">
            <strong>{t('Recurring Purchases')}</strong>
          </p>
          {recurring.map((selection) => (
            <div
              key={selection.product_id}
              className="mt-2 border-t border-dashed border-[#e0e0e0] pt-2 first-of-type:mt-0 first-of-type:border-0 first-of-type:pt-0"
            >
              {compact ? (
                // Angular checkout (.recurring-product-name / .recurring-promo-meta), without "Every".
                <>
                  <p className="text-xs font-semibold text-[#222]">
                    {selection.product_name || t('Product')}
                    {selection.store_name && ` · ${t('Sold by')}: ${selection.store_name}`}
                  </p>
                  <p className="text-xs font-semibold text-brand-orange">
                    {[
                      selection.frequency && `${t(selection.frequency)}${selection.recurrence_days ? ` (${selection.recurrence_days} ${t('days')})` : ''}`,
                      selection.first_order_value && `${t('1st')}: ${formatDiscount({ value: selection.first_order_value, type: selection.first_order_type })}`,
                      selection.recurring_value && `${t('Then')}: ${formatDiscount({ value: selection.recurring_value, type: selection.recurring_type })}`,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                </>
              ) : (
                <>
                  <p className="text-xs font-semibold text-[#222]">{selection.product_name || t('Product')}</p>
                  <p className="text-xs font-semibold text-brand-orange">
                    {recurringSavingsText(
                      t,
                      { value: selection.first_order_value, type: selection.first_order_type },
                      { value: selection.recurring_value, type: selection.recurring_type },
                    )}
                  </p>
                  <p className="text-xs text-[#555]">{t(selection.frequency)}</p>
                </>
              )}
            </div>
          ))}
        </div>
      )}

      <p className="flex items-center justify-between border-t border-[#e0dfdf] p-2.5 text-[15px] tracking-[0.5px] text-[#bf0000]">
        <strong>{t('Estimated Total')}</strong>
        <strong>₹{total}</strong>
      </p>

      {/* Phones: sticky total + continue bar (Angular: .stickyButton-base-stickyButton). */}
      <div
        data-sticky-bar
        className="fixed inset-x-0 bottom-0 z-[11] hidden border-t border-[#d4d5d9] bg-white p-2.5 shadow-[0_-1px_4px_0_rgb(0_0_0/15%)] max-[480px]:flex"
      >
        <button
          type="button"
          onClick={() => ref.current?.scrollIntoView({ behavior: 'smooth' })}
          className="h-[55px] w-2/5 cursor-pointer pt-1 pl-1.5 text-left"
        >
          <span className="block text-base font-semibold text-[#282c3f]">₹{total}</span>
          <span className="text-xs font-semibold text-brand-orange">{t('VIEW DETAILS')}</span>
        </button>
        <button
          type="button"
          onClick={onCheckout}
          className="h-[50px] w-3/5 cursor-pointer rounded border-b border-[#d4d5d9] bg-brand-orange p-2.5 text-sm font-semibold tracking-[1px] text-white"
        >
          {t(stickyLabel)}
        </button>
      </div>
    </div>
  );
}
