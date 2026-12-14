import type { ProductSummary } from '@/features/products/types';

export interface CartItemAttribute {
  attribute_name: string;
  attribute_value_name: string;
}

/** `cart_item` of a get-cart row. Money arrives as strings. */
export interface CartItem {
  /** Cart line id: used to include/exclude the line from checkout. */
  id: number;
  /** Cart id: used for quantity, delete and save-for-later. */
  cart_id?: number | null;
  product_id: number;
  product_name: string;
  store_name?: string | null;
  sold_by?: string | null;
  store_id?: number | null;
  quantity: number | string;
  min_quantity?: number | null;
  max_quantity?: number | null;
  /** Unit price the shopper pays. */
  price: string;
  discounted_price?: string | null;
  /** 1/true when the line is included in checkout. */
  checkout?: boolean | number | string | null;
  has_any_recurrence?: boolean | number | null;
  added_shopping_list_ids?: string | null;
  attributes?: CartItemAttribute[];
  image_name?: string | null;
  dir_name?: string | null;
  featured_image_name?: string | null;
  featured_dir_name?: string | null;
  /** Storage rows; on checkout they can also carry the chosen attributes (Angular: getItemAttributes). */
  cart_storage?: { image_name?: string | null; dir_name?: string | null; attribute_name?: string | null; attribute_value_name?: string | null }[];
}

export interface CartRow {
  id: number;
  cart_item?: CartItem | null;
  /** Some responses flag recurrence on the row instead of the item. */
  has_any_recurrence?: boolean | number | null;
}

export interface TaxLine {
  product_name: string;
  tax_amount?: string | number | null;
  tax_percentage?: string | number | null;
}

/** `order_detials` (sic) of get-cart. Values are shown as sent. */
export interface CartTotals {
  items_quantity?: number | string;
  sub_total?: string | number;
  delivery?: string | number;
  discounts?: string | number;
  tax_value?: string | number;
  /** Shown next to "Estimated taxes" on the checkout page. */
  estimated_taxes_in_percentage?: string | number | null;
  estimated_total?: string | number;
  tax_breakdown?: TaxLine[];
  first_order_discount?: string | number | null;
  recurring_discount?: string | number | null;
}

/** Product saved in one of the shopper's lists (items_in_your_shopping_list). */
export interface ListProduct {
  product_id: number;
  product?: {
    price?: string;
    special_price?: string;
    discount?: number;
    discount_price?: string | null;
    avg_rating?: number | null;
    added_shopping_list_ids?: string | null;
    product_description?: { product_id: number; slug: string; product_name: string; featured_image_name?: string | null; featured_dir_name?: string | null };
  };
}

export interface SavedForLater {
  cartId: number;
  productName: string;
  slug: string;
  price: string;
  image: string | null;
  imageDir: string | null;
}

export interface Cart {
  rows: CartRow[];
  totals: CartTotals;
  listProducts: ListProduct[];
  alsoViewed: ProductSummary[];
  /** Loyalty points balance, when the API includes it. */
  theians: number;
}
