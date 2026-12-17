import { api } from '@/lib/api/client';
import { ENDPOINTS } from '@/lib/api/endpoints';
import type { ApiResponse } from '@/lib/api/types';
import type { ProductSummary } from '@/features/products/types';
import type { Cart, CartRow, CartTotals, ListProduct, SavedForLater } from './types';
import { extractTheians } from './utils';

/** Exactly one of the two ids is set: the user's when signed in, the guest cart id otherwise. */
export type CartOwner = { user_id: string; unique_id: null } | { user_id: null; unique_id: string };

export interface SaveCartRequest {
  product_id: number;
  quantity: number;
  /** Unit price shown to the shopper. */
  price: number;
  /** Variant id, 0 when the product has none. */
  product_variants: number;
  selected_attribute: { attr_id: number; attribute_value_id: number }[];
  has_any_recurrence: boolean;
  is_recurring?: boolean;
  discount_phase?: 'first_order';
  recurring_promo_id?: number;
  recurrence_id?: number;
}

interface SaveCartResponse extends ApiResponse {
  /** True when the product was already in the cart and only its quantity changed. */
  is_update?: boolean;
}

interface GetCartResponse extends ApiResponse {
  records?: {
    cart?: CartRow[];
    items_in_your_shopping_list?: { shopping_list_products?: ListProduct[] }[];
    customer_also_viewed?: ProductSummary[];
  };
  order_detials?: CartTotals;
}

export interface RecurrenceDetail {
  product_id: number;
  is_recurrence: boolean;
  [key: string]: unknown;
}

interface SaveForLaterRow {
  id?: number;
  cart_id?: number;
  cart_item?: Record<string, unknown>;
  item?: Record<string, unknown>;
  product?: Record<string, unknown>;
}

interface CartCountResponse extends ApiResponse {
  count: number;
}

/** Products across all lists, once each (Angular: combinedShoppingListProducts). */
function listProducts(lists: { shopping_list_products?: ListProduct[] }[] = []) {
  const seen = new Set<number>();
  return lists
    .flatMap((list) => list.shopping_list_products ?? [])
    .filter((row) => row.product?.product_description && !seen.has(row.product_id) && seen.add(row.product_id));
}

type Loose = Record<string, unknown> & {
  product?: Loose;
  product_description?: Loose;
  cart_storage?: { image_name?: string | null; dir_name?: string | null }[];
};

/** Angular normalizeSaveForLater: the same fallbacks for the id, name, price, slug and image. */
function toSavedForLater(row: SaveForLaterRow): SavedForLater | null {
  const raw = row as unknown as Loose;
  const item = ((raw.cart_item ?? raw.item ?? raw.product ?? raw) as Loose) || null;
  if (!item) return null;
  const pick = (...values: unknown[]) => values.find((value) => value !== undefined && value !== null && value !== '');
  const cartId = Number(pick(item.cart_id, raw.cart_id, raw.save_for_later_id, raw.id, item.id));
  if (!cartId) return null;
  const desc = item.product_description ?? {};
  const nested = item.product?.product_description ?? {};
  const name = String(pick(item.product_name, desc.product_name, nested.product_name) ?? '');
  const storage = item.cart_storage?.find((entry) => entry.image_name);
  return {
    cartId,
    productName: name,
    slug: String(pick(item.slug, desc.slug, nested.slug) ?? `${item.product_id}-${name.toLowerCase().replace(/\s+/g, '-')}`),
    price: String(pick(item.discounted_price, item.price, item.product?.price) ?? ''),
    image: (pick(item.image_name, item.featured_image_name, storage?.image_name) ?? null) as string | null,
    imageDir: (pick(item.dir_name, item.featured_dir_name, storage?.dir_name) ?? null) as string | null,
  };
}

export const cartApi = {
  get: async (owner: CartOwner, location: { lat: number; lng: number }, recurrenceDetails: RecurrenceDetail[]): Promise<Cart> => {
    const response = await api.post<GetCartResponse>(ENDPOINTS.cart.get, {
      lat: location.lat,
      lng: location.lng,
      ...owner,
      is_recurrence: recurrenceDetails.some((detail) => detail.is_recurrence),
      recurrence_details: recurrenceDetails,
    });
    const records = response.records ?? {};
    return {
      rows: (records.cart ?? []).filter((row) => row && row.id != null),
      totals: response.order_detials ?? {},
      listProducts: listProducts(records.items_in_your_shopping_list),
      alsoViewed: records.customer_also_viewed ?? [],
      theians: extractTheians(response as unknown as Record<string, unknown>),
    };
  },

  /** A guest has no token: the guest cart id names the owner (the API reads it from the query string). */
  remove: (owner: CartOwner, cartId: number) => api.delete(`${ENDPOINTS.cart.deleteItem}${cartId}`, owner.unique_id ? { unique_id: owner.unique_id } : undefined),

  updateQuantity: (owner: CartOwner, cartId: number, quantity: number, productId: number) =>
    api.post(ENDPOINTS.cart.updateQuantity, { ...owner, cart_item_id: cartId, quantity, product_id: productId }),

  /** Include or exclude a line from checkout. */
  setInCheckout: (owner: CartOwner, cartItemId: number, checkout: boolean) => api.post(ENDPOINTS.cart.updateItem, { ...owner, cart_item_id: cartItemId, checkout }),

  saveForLater: async (owner: CartOwner, location: { lat: number; lng: number }) => {
    const response = await api.post<ApiResponse & { records?: unknown; save_for_later?: unknown; cart?: unknown }>(ENDPOINTS.cart.saveForLater, {
      ...owner,
      lat: location.lat,
      lng: location.lng,
    });
    // The API has used several shapes for this list.
    const records = (response.records ?? (response as { data?: unknown }).data) as Record<string, unknown> | unknown[] | undefined;
    const rows = (
      Array.isArray(records) ? records : (records?.save_for_later ?? records?.cart ?? records?.items ?? response.save_for_later ?? response.cart ?? [])
    ) as SaveForLaterRow[];
    return rows.map(toSavedForLater).filter((row): row is SavedForLater => row !== null);
  },

  moveToSaveForLater: (owner: CartOwner, cartId: number) => api.post(ENDPOINTS.cart.moveToSaveForLater, { cart_id: cartId, ...owner }),

  moveToCart: (owner: CartOwner, cartId: number) => api.post(ENDPOINTS.cart.moveToCart, { cart_id: cartId, ...owner }),

  save: (owner: CartOwner, item: SaveCartRequest) => api.post<SaveCartResponse>(ENDPOINTS.cart.save, { ...owner, ...item }),

  totalCount: async (owner: CartOwner) => {
    const response = await api.post<CartCountResponse>(ENDPOINTS.cart.totalCount, owner);
    return Number(response.count) || 0;
  },
};
