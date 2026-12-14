/**
 * Filters, sorting and paging for the category and "See More" listings.
 *
 * Everything lives in the URL with the same names the Angular app used
 * (`min_price`, `averageRating`, `store_id=[3,5]`, ...) so old links still work.
 */

export const PAGE_SIZE = 10;

export const SORT_OPTIONS = [
  { label: 'Best Seller', value: '3' },
  { label: 'Popularity', value: '1' },
  { label: 'Rating', value: '2' },
  { label: 'Price (high to low)', value: 'DESC' },
  { label: 'Price (low to high)', value: 'ASC' },
] as const;

export type SortValue = (typeof SORT_OPTIONS)[number]['value'];
export const DEFAULT_SORT: SortValue = '2';

export interface ListingFilters {
  minPrice: number | null;
  maxPrice: number | null;
  averageRating: number | null;
  minDiscount: number | null;
  maxDiscount: number | null;
  storeIds: number[];
  sort: SortValue;
  page: number;
}

/** URL parameter names, shared with the Angular app. */
export const LISTING_PARAMS = {
  minPrice: 'min_price',
  maxPrice: 'max_price',
  averageRating: 'averageRating',
  minDiscount: 'min_discount',
  maxDiscount: 'max_discount',
  storeIds: 'store_id',
  sort: 'sort',
  page: 'page',
} as const;

/** `patchQuery` patch that removes every filter (and the page) but keeps the sort. */
export const CLEAR_FILTERS: Record<string, null> = Object.fromEntries(
  Object.values(LISTING_PARAMS)
    .filter((key) => key !== LISTING_PARAMS.sort)
    .map((key) => [key, null]),
);

function intParam(value: string | null) {
  const number = value === null ? Number.NaN : Number.parseInt(value, 10);
  return Number.isNaN(number) ? null : number;
}

function storeIdsParam(value: string | null) {
  try {
    const parsed: unknown = JSON.parse(value ?? '[]');
    return Array.isArray(parsed) ? parsed.map(Number).filter((id) => Number.isInteger(id)) : [];
  } catch {
    return [];
  }
}

export function parseListingFilters(params: URLSearchParams): ListingFilters {
  const sort = params.get(LISTING_PARAMS.sort);
  return {
    minPrice: intParam(params.get(LISTING_PARAMS.minPrice)),
    maxPrice: intParam(params.get(LISTING_PARAMS.maxPrice)),
    averageRating: intParam(params.get(LISTING_PARAMS.averageRating)),
    minDiscount: intParam(params.get(LISTING_PARAMS.minDiscount)),
    maxDiscount: intParam(params.get(LISTING_PARAMS.maxDiscount)),
    storeIds: storeIdsParam(params.get(LISTING_PARAMS.storeIds)),
    sort: SORT_OPTIONS.some((option) => option.value === sort) ? (sort as SortValue) : DEFAULT_SORT,
    page: Math.max(1, intParam(params.get(LISTING_PARAMS.page)) ?? 1),
  };
}

export function hasActiveFilters(filters: ListingFilters) {
  return (
    filters.minPrice !== null || filters.maxPrice !== null || filters.averageRating !== null || filters.minDiscount !== null || filters.storeIds.length > 0
  );
}

/**
 * New query string with `patch` applied (`null` removes a key). Any change
 * other than the page itself goes back to page 1, unlike Angular, which kept
 * you on e.g. page 4 of a list that now had one page.
 */
export function patchQuery(current: URLSearchParams, patch: Record<string, string | number | null>) {
  const next = new URLSearchParams(current);
  for (const [key, value] of Object.entries(patch)) {
    if (value === null || value === '') next.delete(key);
    else next.set(key, String(value));
  }
  if (!(LISTING_PARAMS.page in patch)) next.delete(LISTING_PARAMS.page);
  const query = next.toString();
  return query ? `?${query}` : '';
}

/** Request body fields shared by both listing endpoints. */
export function listingRequestBody(filters: ListingFilters, location: { lat: number; lng: number }) {
  return {
    lat: location.lat,
    lng: location.lng,
    min_price: filters.minPrice,
    max_price: filters.maxPrice,
    averageRating: filters.averageRating,
    min_discount: filters.minDiscount,
    max_discount: filters.maxDiscount,
    sort: filters.sort,
    per_page: PAGE_SIZE,
    page: filters.page,
  };
}

/** "11-20 of 37 results" numbers. */
export function resultRange(page: number, total: number) {
  const start = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  return { start, end: Math.min(total, page * PAGE_SIZE), total };
}
