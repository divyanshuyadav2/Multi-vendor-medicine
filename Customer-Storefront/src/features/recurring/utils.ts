import { formatPrice } from '@/features/products/utils';
import type { OfferDiscount, RecurrencePlan, RecurringOffer, RecurringSelection } from './types';

/** Price after a discount, never below 0. */
export function applyDiscount(base: number, discount: OfferDiscount) {
  const value = discount.type === 'percentage' ? base - (base * discount.value) / 100 : base - discount.value;
  return Math.max(0, value);
}

/** "5%" or "$5.00". */
export function formatDiscount(discount: OfferDiscount) {
  return discount.type === 'percentage' ? `${Number(discount.value.toFixed(2))}%` : formatPrice(discount.value);
}

/** "Save 20% on 1st order & 15% on each recurring order". */
export function recurringSavingsText(t: (key: string) => string, firstOrder: OfferDiscount, recurring: OfferDiscount) {
  // Angular only printed the parts with a value.
  const first = firstOrder.value ? `${formatDiscount(firstOrder)} ${t('on 1st order')}` : '';
  const each = recurring.value ? `${formatDiscount(recurring)} ${t('on each recurring order')}` : '';
  if (!first && !each) return '';
  return `${t('Save')} ${[first, each].filter(Boolean).join(' & ')}`;
}

export function selectionFor(
  offer: RecurringOffer,
  plan: RecurrencePlan,
  product: { product_id: number; product_name?: string | null; store_id?: number | null; store_name?: string | null },
): RecurringSelection {
  return {
    product_id: product.product_id,
    product_name: product.product_name ?? null,
    store_id: product.store_id ?? null,
    store_name: product.store_name ?? null,
    promo_id: offer.id,
    recurrence_id: plan.id,
    frequency: plan.title,
    recurrence_days: plan.days,
    start_date: offer.startDate,
    first_order_value: offer.firstOrder.value,
    first_order_type: offer.firstOrder.type,
    recurring_value: offer.recurring.value,
    recurring_type: offer.recurring.type,
    first_order_raw: offer.firstOrder.raw,
    recurring_raw: offer.recurring.raw,
  };
}

/** Request fields for one recurring product (cart, checkout, payment). */
export function recurringDetail(selection: RecurringSelection) {
  return {
    product_id: selection.product_id,
    product_name: selection.product_name,
    store_id: selection.store_id,
    store_name: selection.store_name,
    recurring_promo_id: selection.promo_id,
    recurrence_id: selection.recurrence_id,
    recurrence_title: selection.frequency,
    recurrence_days: selection.recurrence_days,
    start_date: selection.start_date,
    // Angular sent the promo's own value/type, null when empty.
    first_order_value: selection.first_order_raw ? selection.first_order_raw.value || null : selection.first_order_value,
    first_order_type: selection.first_order_raw ? selection.first_order_raw.type || null : selection.first_order_type,
    recurring_value: selection.recurring_raw ? selection.recurring_raw.value || null : selection.recurring_value,
    recurring_type: selection.recurring_raw ? selection.recurring_raw.type || null : selection.recurring_type,
    discount_phase: 'first_order' as const,
  };
}

/** `{ is_recurring, discount_phase, recurring_details }` spread into checkout requests. */
export function recurringPayload(selections: RecurringSelection[]) {
  return {
    is_recurring: selections.length > 0,
    discount_phase: 'first_order' as const,
    recurring_details: selections.map(recurringDetail),
  };
}
