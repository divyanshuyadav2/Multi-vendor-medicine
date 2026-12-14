import type { ProductSummary } from '@/features/products/types';

export interface ProductAttributeValue {
  attribute_id: number;
  attribute_name: string;
  attribute_value_id: number;
  attribute_value_name: string;
  image_name?: string | null;
  dir_name?: string | null;
}

export interface OpeningHours {
  day: string;
  /** "open" or "close". */
  status: string;
  from: string;
  to: string;
}

export interface ProductReview {
  user_id: number;
  username?: string | null;
  first_name?: string | null;
  /** Reviewer avatar file. */
  image_name?: string | null;
  dir_name?: string | null;
  created_at: string;
  rating: string | number;
  title?: string | null;
  review?: string | null;
  feature_rating?: { name: string; rating: number }[];
  /** Full image URLs. */
  image?: string[];
}

export interface MedicinePackingOption {
  id: number;
  packing_id: number | null;
  packing_name: string;
  unit_type: string;
  pack_size: string;
  batch_number: string;
  expiry_date: string;
  sku: string;
  mrp?: string | null;
  price: string;
  special_price?: string | null;
  quantity: number;
  status: number;
}

/** `records[0]` of get_product_details. Money arrives as strings. */
export interface ProductDetails {
  id: number;
  product_id: number;
  slug: string;
  product_name: string;
  brand?: string | null;
  manufacturer?: string | null;
  division?: { id: number; name: string; slug: string } | null;
  salt?: { id: number; name: string; slug: string } | null;
  composition?: string | null;
  dosage_form?: string | null;
  prescription_required?: boolean;
  hsn_code?: string | null;
  storage_instructions?: string | null;
  mrp?: string | null;
  packings?: MedicinePackingOption[];
  description?: string | null;
  specification?: string | null;
  meta_title?: string | null;
  meta_description?: string | null;
  meta_keywords?: string | null;
  price: string;
  special_price?: string | null;
  discount?: number | null;
  /** 1 = percentage, anything else = flat amount. */
  discount_type?: number | null;
  /** Minimum order quantity. */
  quantity?: number | null;
  min_quantity?: number | null;
  max_quantity?: number | null;
  /** Units in stock. */
  total_quantity?: number | null;
  status?: number | string | boolean | null;
  featured_image_name?: string | null;
  featured_dir_name?: string | null;
  gallery?: { image_name: string; dir_name?: string | null }[];
  sub_categories?: { slug: string; category_name: string }[];
  added_shopping_list_ids?: string | null;
  store_id: number;
  store_name?: string | null;
  store_address?: { address_line_1?: string; address_1?: string; address_2?: string }[];
  open_hours?: OpeningHours[];
  attr?: ProductAttributeValue[];
  avg_rating?: number | null;
  total_reviews?: number | null;
  all_average_rating?: Record<string, number>;
  feature_reviews?: Record<string, number> | unknown[];
  user_reviews?: ProductReview[];
  customer_also_bought?: ProductSummary[];
}

/** Variant chosen by attributes; overrides the product's price, stock and images. */
export interface ProductVariant {
  id: number | null;
  product_name?: string | null;
  description?: string | null;
  specification?: string | null;
  price?: string | null;
  special_price?: string | null;
  discount?: number | null;
  discount_type?: number | null;
  quantity?: number | null;
  status?: number | string | boolean | null;
  /** The stock row of the match. Present even when `id` is null (a match on some attributes only). */
  inventory_id?: number | null;
  sku?: string | null;
  images?: { image_name: string; dir_name?: string | null }[];
}

export interface AttributeGroup {
  id: number;
  name: string;
  values: ProductAttributeValue[];
}
