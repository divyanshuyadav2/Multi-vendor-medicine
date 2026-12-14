export type PromoType = "fixed" | "percentage";

/** A product on a promo code, with where it is sold. */
export interface PromoProduct {
  id: number;
  sku: string | null;
  product_name: string | null;
  store_id: number | null;
  store_name: string | null;
}

export interface PromoWindow {
  start: string;
  end: string;
}

export interface PromoCode {
  id: number;
  name: string;
  coupon_code: string;
  description: string | null;
  type: PromoType;
  value: string;
  max_value: string | null;
  max_frequency: number | null;
  max_user_frequency: number | null;
  start_date: string | null;
  end_date: string | null;
  recurrence: string | null;
  recurring_days: number | null;
  product_ids: number[];
  products: PromoProduct[];
  status: boolean;
  next_schedules: PromoWindow[];
  created_at: string | null;
}

/** How often a promo code repeats (the choices of its form). */
export interface Recurrence {
  id: number;
  title: string;
  /** The longest window that fits in one step. */
  days: number;
  created_at?: string | null;
}
