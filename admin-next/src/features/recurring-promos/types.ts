import type { Recurrence } from "@/features/promocode/types";

export type PurchaseType = "percentage" | "amount";

export interface RecurringProduct {
  product_id: number;
  product_name: string | null;
  product_sku: string | null;
}

export interface RecurringStoreGroup {
  store_id: number;
  store_name: string | null;
  products: RecurringProduct[];
}

export interface RecurringPromo {
  id: number;
  name: string;
  start_date: string | null;
  value: string;
  type: PurchaseType;
  firstvalue: string;
  firsttype: PurchaseType;
  recurrence_ids: number[];
  recurrence_details: Recurrence[];
  status: "active" | "inactive";
  product_ids: number[];
  product_json: RecurringStoreGroup[];
  vendor: {
    vendor_id: number;
    vendor_name: string;
    user_type: string | null;
    email: string | null;
    business_name: string | null;
    store_name: string | null;
  };
  created_at: string | null;
}
