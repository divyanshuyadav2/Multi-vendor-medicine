export interface ShoppingList {
  id: number;
  name: string;
  /** 1 = the user's default list. */
  is_primary: number;
  /** Number of products in the list (sent by GET shopping/list). */
  item?: number | string;
}

export type Priority = 'Low' | 'Medium' | 'High';

/** One product in a list (POST shopping/list/product/list -> records). */
export interface ListItem {
  /** Sent back to remove_item_from_shopping_list/:id/:listId, as in Angular. */
  id: number;
  product_id: number;
  product_name: string;
  slug?: string | null;
  featured_image_name?: string | null;
  /** Folder of the image (e.g. "uploads"); store_documents when missing. */
  featured_dir_name?: string | null;
  price: string | number;
  discount_price?: string | number | null;
  quantity?: string | number | null;
  added_at?: string | null;
  avg_rating?: number | string | null;
  total_review?: number | string | null;
  store_name?: string | null;
  store?: { mobile?: string | null; store_address?: { address_line_1?: string | null } | null } | null;
  shopping_list_priority?: string | null;
  shopping_list_needs?: string | number | null;
  shopping_list_has?: string | number | null;
  shopping_list_comment?: string | null;
  priority?: string | null;
  needs?: string | number | null;
  has?: string | number | null;
  comment?: string | null;
}

export interface ListDetail {
  name: string;
  isPrimary: number;
  items: ListItem[];
  estimatedTotal: number;
}

/** A product suggestion while adding to a list (product/search-list, product/image-search). */
export interface SearchProduct {
  id?: number;
  product_id?: number;
  product_name: string;
  featured_image_name?: string | null;
  featured_dir_name?: string | null;
  store_name?: string | null;
  avg_rating?: number | string | null;
  total_reviews?: number | string | null;
  base_price?: number | string | null;
  /** Percentage when discount_type is 1, an amount when it is 3. */
  discount?: number | string | null;
  discount_type?: number | string | null;
}

/** The comment / priority / need / has notes on a list item. */
export interface ItemNotes {
  comment: string;
  priority: '' | Priority;
  needs: string;
  has: string;
}
