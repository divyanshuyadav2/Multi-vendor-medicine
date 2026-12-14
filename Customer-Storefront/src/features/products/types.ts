/**
 * Product as returned in listings (home rails, search, category, see-more).
 * Prices arrive as strings ("200.00").
 */
export interface ProductSummary {
  id: number;
  product_id: number;
  slug: string;
  product_name: string;
  /** File name inside NEXT_PUBLIC_STORAGE_URL; may contain spaces. */
  featured_image_name: string | null;
  /** Storage folder when not the default `store_documents`. */
  featured_dir_name?: string | null;
  price: string;
  /** Set when the product is discounted; shown instead of `price`. */
  discount_price?: string | null;
  discount?: number;
  /** 1 = percentage, 2 = fixed amount. */
  discount_type?: number;
  avg_rating?: number | null;
  total_review?: number | null;
  total_reviews?: number | null;
  stock?: string;
  store_id?: number;
  store_name?: string;
  sold_by?: string;
  /** Present only when the listing API returns it. */
  prescription_required?: boolean;
  /** Comma-separated shopping list ids that already contain this product (signed-in users). */
  added_shopping_list_ids?: string | null;
}
