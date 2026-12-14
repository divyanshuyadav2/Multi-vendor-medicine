export interface ProductStore {
  id: number;
  store_name: string | null;
  email: string | null;
  website: string | null;
  calling_code: string | null;
  mobile: string | null;
  address_1: string | null;
  address_2: string | null;
  city: string | null;
  township: string | null;
  neighborhood: string | null;
  state_name: string | null;
  country_name: string | null;
}

export interface ProductAttributeLink {
  id: number;
  attribute_name: string;
  attribute_value: { id: number; attribute_value_name: string | null } | null;
}

/** One row of the admin product list. */
export interface Product {
  product_id: number;
  store_id: number;
  product_name: string | null;
  product_sku: string | null;
  mpn: string | null;
  gtin: string | null;
  brand: string | null;
  manufacturer?: string | null;
  division_id?: number | null;
  salt_id?: number | null;
  composition?: string | null;
  dosage_form?: string | null;
  prescription_required?: boolean;
  hsn_code?: string | null;
  mrp?: string | null;
  price: string | null;
  special_price: string | null;
  quantity: number | null;
  status: number;
  description: string | null;
  specification: string | null;
  keywords: string[];
  featured_image_url: string | null;
  category_map: string[];
  gallery: { id: number; image_url: string | null }[];
  attr: ProductAttributeLink[];
  product_store: ProductStore;
}

/** A picture of a product: its stored name and folder, and the address to show. */
export interface ProductImage {
  image_name: string;
  dir_name: string;
  url: string;
}

export interface CategoryChoice {
  id: number;
  category_name: string;
  pathByName: string[];
}

export interface AttributeOption {
  id: number;
  attribute_name: string;
  attribute_values: { id: number; attribute_value_name: string; selected: boolean }[];
  selected: number[];
}

/** The product as the edit form receives it. */
export interface ProductForEdit extends Product {
  product_code_type: string | null;
  tax_on_product: number | null;
  discount: number | null;
  discount_type: number | null;
  meta_title: string | null;
  meta_description: string | null;
  category_id: number | null;
  category: { id: number; category_name: string } | null;
  total_quantity: number | null;
  gallery: { id: number; image_name: string; dir_name: string | null; image_url: string | null }[];
}

/** What the add and edit form sends (the old API's field names). */
export interface ProductPayload {
  /** Only when a draft is saved again. */
  product_id?: number;
  store_id: number;
  category_id: number | "";
  product_name: string;
  product_sku: string;
  gtin: string;
  mpn: string;
  brand: string;
  manufacturer?: string;
  division_id?: number | "";
  salt_id?: number | "";
  composition?: string;
  dosage_form?: string;
  prescription_required?: boolean;
  hsn_code?: string;
  mrp?: string;
  product_code_type: string;
  tax_on_product: string;
  price: string;
  product_keyword: string[];
  discount_type: number | "";
  discount: number | "";
  quantity: number | "";
  total_quantity: number | "";
  meta_title: string;
  meta_description: string;
  product_description: string;
  product_specification: string;
  featured_image_name: string;
  featured_dir_name: string;
  image_name: { image_name: string; dir_name: string }[];
  product_attribute: { attribute_id: number; attribute_value_id: number }[];
}

/** One product the bulk import created or updated, with what the picture step needs. */
export interface ImportedProduct {
  id: number;
  product_sku: string;
  name: string;
  action: "created" | "updated";
  attribute_combinations: {
    attribute: string;
    value: string;
    attribute_id: number;
    attribute_value_id: number;
  }[];
  images_required: boolean;
  images_preserved: boolean;
}

export interface ImportResult {
  status: boolean;
  message: string;
  data: ImportedProduct[];
  summary: { total_processed: number; total_errors: number; total_duplicates: number };
  validation_errors: string[];
}
