import { storageImageUrl } from '@/features/products/utils';
import type { OrderAddress, OrderItem, OrderTotals, SelfPickup, StoreAddress } from './types';

/** The day ranges of the "Sort By" select (Angular sortOptions). */
export const DAY_RANGES = [
  { label: 'last 30 days', value: 30 },
  { label: '3 months', value: 90 },
  { label: '6 months', value: 180 },
  { label: '1 year', value: 365 },
] as const;

export const PAGE_SIZES = [5, 10, 25, 100] as const;

const filled = (value: unknown) => value !== null && value !== undefined && String(value).trim() !== '';

/** "2026-11-20 10:00:00" or ISO -> Date (null when unreadable). */
export function parseDate(value: string | null | undefined) {
  if (!value) return null;
  const date = new Date(/^\d{4}-\d{2}-\d{2} /.test(value) ? value.replace(' ', 'T') : value);
  return Number.isNaN(date.getTime()) ? null : date;
}

const locale = () => 'en-IN';

/** Angular's `mediumDate`: "Nov 20, 2026". */
export function mediumDate(value: string | null | undefined, _language?: string) {
  const date = parseDate(value);
  return date ? date.toLocaleDateString(locale(), { month: 'short', day: 'numeric', year: 'numeric' }) : (value ?? '');
}

/** Angular's `MMMM d, y`: "November 20, 2026". */
export function longDate(value: string | null | undefined, _language?: string) {
  const date = parseDate(value);
  return date ? date.toLocaleDateString(locale(), { month: 'long', day: 'numeric', year: 'numeric' }) : (value ?? '');
}

/** Angular's `MMMM d, y, HH:mm:ss`. */
export function longDateTime(value: string | null | undefined, language: string) {
  const date = parseDate(value);
  if (!date) return value ?? '';
  return `${longDate(value, language)}, ${date.toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })}`;
}

export const titleCase = (value: string | null | undefined) =>
  (value ?? '').replace(/\S+/g, (word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase());

export const amount = (value: unknown) => Number.parseFloat(String(value ?? '').replace(/,/g, '')) || 0;

/** "₹" + the value as the API sent it ("12.50"). */
export const dollars = (value: unknown) => `₹${filled(value) ? String(value) : '0.00'}`;

export const orderNumber = (item: OrderItem) => item.custom_order_id || String(item.id);

export function productImage(item: { product?: OrderItem['product'] }) {
  return storageImageUrl(item.product?.featured_image_name?.trim(), item.product?.featured_dir_name || 'store_documents');
}

/** store_address is an object, sometimes an array (Angular getStoreAddress). */
export function storeInfo(item: OrderItem): { address: string | null; mobile: string | null } {
  const store = item.product?.store?.[0];
  const raw = store?.store_address;
  const address: StoreAddress | null | undefined = Array.isArray(raw) ? raw[0] : raw;
  return { address: address?.address_line_1 || address?.address_1 || null, mobile: store?.mobile || null };
}

export function isPickup(item: OrderItem) {
  const flag = item.is_self_pickup;
  const option = String(item.delivery_option || item.delivery_type || '')
    .toLowerCase()
    .replace(/[\s-]+/g, '_');
  return flag === true || flag === 1 || flag === '1' || option === 'self_pickup' || option === 'selfpickup';
}

export function pickupOf(item: OrderItem): SelfPickup {
  return item.self_pickup || item.self_pickup_address || item.pickup_details || {};
}

/** The pickup code, wherever the API put it (Angular decorateOrder). */
export function pickupOtp(item: OrderItem) {
  const pickup = pickupOf(item);
  const value = [item.pickup_otp, item.otp, item.self_pickup_otp, item.pickup_code, pickup.otp, pickup.pickup_otp, pickup.pickup_code].find(filled);
  return value === undefined || value === null ? '' : String(value).trim();
}

export const deliveryDate = (item: OrderItem) => item.delivery_date || item.expected_delivery_date || item.estimated_delivery_date || null;

const nameOf = (value: OrderAddress['state_name']) => (typeof value === 'object' && value ? value.name : value) || '';

/** "Apt 4, Main St, Bella Vista, Panamá, Panamá 0801, Panama" */
export function addressLine(address: OrderAddress | null | undefined) {
  if (!address) return '';
  return [
    address.address_1,
    address.address,
    address.township,
    address.city,
    [nameOf(address.state_name), address.zip_code].filter(Boolean).join(' '),
    nameOf(address.country_name),
  ]
    .filter(filled)
    .join(', ');
}

export const stateName = nameOf;

/** "1st Order Discount" / "Recurring Discount" / "Discount" (Angular getDiscountLabel). */
export function discountLabel(totals: OrderTotals) {
  if (!totals.is_recurring) return 'Discount';
  return totals.recurring_details?.[0]?.discount_phase === 'first_order' ? '1st Order Discount' : 'Recurring Discount';
}

/** Orders with the same number together, in the order the API sent them (Angular groupByOrderId). */
export function groupOrders(items: OrderItem[]) {
  const groups = new Map<string, OrderItem[]>();
  for (const item of items) {
    const key = orderNumber(item);
    groups.set(key, [...(groups.get(key) ?? []), item]);
  }
  return [...groups].map(([orderId, groupItems]) => ({ orderId, items: groupItems }));
}

/** An item can still be cancelled until it ships. */
export const isCancellable = (item: OrderItem) => item.status === 'ordered' || item.status === 'packed';
