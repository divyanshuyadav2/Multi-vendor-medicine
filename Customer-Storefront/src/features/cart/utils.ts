import { storageImageUrl } from '@/features/products/utils';
import type { RecurringSelection } from '@/features/recurring/types';
import { applyDiscount } from '@/features/recurring/utils';
import type { Cart, CartItem, CartRow, CartTotals } from './types';

export const isCorrupted = (row: CartRow) => !row.cart_item?.product_id;

export const isInCheckout = (item: CartItem) => item.checkout === true || item.checkout === 1 || item.checkout === '1' || item.checkout === 'true';

/** Image for a cart line: own image, then featured image, then stored copies (Angular: getCartItemImageSrc). */
export function cartItemImage(item: CartItem) {
  const candidates = [
    { file: item.image_name, dir: item.dir_name },
    { file: item.featured_image_name, dir: item.featured_dir_name },
    ...(item.cart_storage ?? []).map((s) => ({ file: s.image_name, dir: s.dir_name })),
  ];
  const found = candidates.find((c) => c.file);
  return found ? storageImageUrl(found.file, found.dir) : null;
}

/** Chosen attributes: `attributes`, else the ones on `cart_storage` (Angular: getItemAttributes). */
export function itemAttributes(item: CartItem) {
  const list = item.attributes?.length ? item.attributes : (item.cart_storage ?? []);
  return list.filter((attribute) => attribute.attribute_value_name);
}

/** "11-sapphire-pendant", built the way Angular did for cart links. */
export const cartItemSlug = (item: CartItem) => `${item.product_id}-${item.product_name.toLowerCase().replace(/\s+/g, '-')}`;

export const displayPrice = (item: CartItem) => item.discounted_price || item.price;

/**
 * Price to strike through when it is higher than what the shopper pays: a list
 * price from the same product in the lists/also-viewed data, else the cart
 * item's own `price` (Angular: attachOriginalPrices + getCartStrikePrice).
 */
type PriceSource = { price?: string | null; discount_price?: string | null; special_price?: string | null; discount?: number | null };

export function strikePrices(cart: Pick<Cart, 'rows' | 'listProducts' | 'alsoViewed'>, details?: Map<number, PriceSource>) {
  const sources = new Map<number, PriceSource>();
  for (const product of cart.alsoViewed) sources.set(product.product_id ?? product.id, { ...product });
  for (const row of cart.listProducts) if (row.product) sources.set(row.product_id, { ...sources.get(row.product_id), ...row.product });
  // Angular patched the same prices from get_product_details, which ran last.
  for (const [productId, product] of details ?? []) sources.set(productId, { ...sources.get(productId), ...product });

  const result = new Map<number, string>();
  for (const row of cart.rows) {
    const item = row.cart_item;
    if (!item?.product_id) continue;
    const source = sources.get(Number(item.product_id));
    const buying = Number(item.price) || 0;
    const list = Number(source?.price);
    const discountPrice = Number(source?.discount_price);
    const special = Number(source?.special_price);
    const discount = Number(source?.discount) || 0;
    let original = 0;
    if (list > buying + 0.001) original = list;
    else if (list > 0 && discountPrice > 0 && list > discountPrice + 0.001) original = list;
    else if (list > 0 && discount > 0 && buying > 0 && list >= buying) original = list;
    else if (special > buying + 0.001) original = special;
    // Angular: the struck price is that list price when it's above the buying
    // price, otherwise the buying price itself (e.g. $390 struck, $375 shown).
    const strike = original > buying + 0.001 ? original : buying;
    const shown = Number(displayPrice(item)) || 0;
    if (strike > shown + 0.001) result.set(row.id, strike.toFixed(2));
  }
  return result;
}

/**
 * Adds the subscribe-and-save first-order discount to the totals when the API
 * hasn't already (Angular: applyFirstOrderDiscountToOrder).
 */
export function withFirstOrderDiscount(totals: CartTotals, rows: CartRow[], selections: Record<number, RecurringSelection>) {
  if ((totals.first_order_discount ?? '') !== '' || (totals.recurring_discount ?? '') !== '') return totals;
  const discount = rows.reduce((sum, row) => {
    const item = row.cart_item;
    const selection = item && selections[Number(item.product_id)];
    if (!item || !selection) return sum;
    const base = Number(item.price) || 0;
    const firstOrder = applyDiscount(base, { value: selection.first_order_value, type: selection.first_order_type });
    return sum + Math.max(0, base - firstOrder) * (Number(item.quantity) || 1);
  }, 0);
  if (discount <= 0) return totals;
  return {
    ...totals,
    discounts: ((Number(totals.discounts) || 0) + discount).toFixed(2),
    estimated_total: Math.max(0, (Number(totals.estimated_total) || 0) - discount).toFixed(2),
    first_order_discount: discount.toFixed(2),
  };
}

/** Theians balance from whichever field the API used (Angular: extractAvailableTheians). */
export function extractTheians(payload: Record<string, unknown> | null | undefined): number {
  if (!payload) return 0;
  const get = (path: string) => path.split('.').reduce<unknown>((v, k) => (v as Record<string, unknown> | undefined)?.[k], payload);
  for (const path of [
    'available_theians',
    'theians_balance',
    'theians',
    'user_theians',
    'records.available_theians',
    'records.theians_balance',
    'records.theians',
    'order_detials.available_theians',
    'order_details.available_theians',
    'user.theians',
    'user.theians_balance',
  ]) {
    const value = get(path);
    if (value === undefined || value === null || value === '') continue;
    const number = Number(value);
    if (!Number.isNaN(number) && number >= 0) return number;
  }
  return 0;
}

/** Quantity limits: min_quantity (≥1), max_quantity (>1) else 100 (Angular cart rules). */
export function quantityRange(item: CartItem) {
  const min = (item.min_quantity ?? 0) > 0 ? Number(item.min_quantity) : 1;
  const max = (item.max_quantity ?? 0) > 1 ? Number(item.max_quantity) : 100;
  return { min, max: Math.max(min, max) };
}
