import { env } from '@/config/env';
import type { ProductSummary } from './types';

/** The first entry when the API sends a JSON array string ('["uploads/a.jpg"]'), else the value itself. */
function firstImage(value: string) {
  if (!value.startsWith('[')) return value;
  try {
    const [first] = JSON.parse(value) as unknown[];
    return typeof first === 'string' ? first.trim() : '';
  } catch {
    return '';
  }
}

/**
 * Absolute URL for an uploaded image, or null. The API sends a file name plus
 * the folder it is in (`dir_name` / `featured_dir_name`, e.g. "uploads");
 * without a folder the file is in store_documents (NEXT_PUBLIC_STORAGE_URL).
 * Full URLs pass through, and a path that already has its folder
 * ("uploads/a.jpg", or a JSON array of such paths) is read from the storage root.
 */
export function storageImageUrl(fileName: string | null | undefined, dirName?: string | null) {
  const name = firstImage(fileName?.trim() ?? '');
  if (!name || name === 'null' || name === 'undefined') return null;
  if (/^https?:\/\//.test(name)) return name;
  if (name.includes('/')) {
    const path = name.replace(/^\/+/, '').split('/').map(encodeURIComponent).join('/');
    return new URL(path, new URL('../', env.storageUrl)).toString();
  }
  const base = dirName?.trim() ? new URL(`../${encodeURIComponent(dirName.trim())}/`, env.storageUrl).toString() : env.storageUrl;
  return `${base}${encodeURIComponent(name)}`;
}

/**
 * Price the way Angular printed it: "₹" + the value as sent ("375.00" from the
 * API, 85 from Algolia), no thousands separator. Computed numbers get 2 decimals.
 */
export function formatPrice(value: string | number | null | undefined) {
  if (value === null || value === undefined || value === '') return '';
  if (typeof value === 'string') return Number.isNaN(Number.parseFloat(value)) ? '' : `₹${value.trim()}`;
  return Number.isNaN(value) ? '' : `₹${value.toFixed(2)}`;
}

/** Current price and, when discounted, the original price to strike through. */
export function productPricing(product: Pick<ProductSummary, 'price' | 'discount_price'>) {
  // Angular showed discount_price whenever the API sent one, even "0.00".
  const discounted = product.discount_price !== null && product.discount_price !== undefined && product.discount_price !== '';
  return discounted
    ? { current: formatPrice(product.discount_price), original: formatPrice(product.price) }
    : { current: formatPrice(product.price), original: null };
}

export function reviewCount(product: Pick<ProductSummary, 'total_review' | 'total_reviews'>) {
  return product.total_review ?? product.total_reviews ?? 0;
}

/** "3,7" -> [3, 7] */
export function parseListIds(value: string | null | undefined) {
  return (value ?? '')
    .split(',')
    .map((id) => Number.parseInt(id, 10))
    .filter((id) => !Number.isNaN(id));
}
