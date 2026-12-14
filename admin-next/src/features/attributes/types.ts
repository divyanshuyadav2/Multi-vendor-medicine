export interface AttributeValue {
  id: number;
  attribute_value_name: string;
  image_url?: string;
}

export interface Attribute {
  id: number;
  attribute_name: string;
  type: string | null;
  created_at: string | null;
  attribute_values: AttributeValue[];
  product: { id: number; product_name: string | null; product_sku: string | null } | null;
}

/** One row of the attribute value list. */
export interface AttributeValueRow {
  id: number;
  attribute_id: number;
  attribute_value_name: string;
  attribute_name: string;
  product_id: number | null;
  product_name: string;
  gtin: string;
  image_url: string;
  created_at: string | null;
}

export interface ProductChoice {
  product_id: number;
  gtin: string | null;
  product_name: string | null;
}
