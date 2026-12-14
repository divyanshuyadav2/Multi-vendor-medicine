export interface Category {
  id: number;
  category_name: string;
  parent_id: number;
  parent_name: string;
  status: number;
  description: string;
  image_name: string;
  dir_name: string;
  image_url: string | null;
  features: string[];
  meta_title: string | null;
  meta_keywords: string[];
  meta_description: string | null;
  attribute_id: number[];
  /** Only when one category is read: its parents, nearest first. */
  parent?: { id: number; parent_id: number; category_name: string }[];
}

export interface CategoryChoice {
  id: number;
  category_name: string;
}

/** What the add and edit form sends (the old API's field names). */
export interface CategoryPayload {
  category_name: string;
  parent_id: number;
  attribute_id: number[];
  status: boolean;
  description: string;
  features: string[];
  meta_title: string;
  meta_keywords: string[];
  meta_description: string;
  image_name: string;
  dir_name: string;
}
