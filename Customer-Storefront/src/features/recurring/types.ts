/** Discount in an offer: `percentage` of the price, or a flat amount. */
export interface OfferDiscount {
  value: number;
  type: 'percentage' | 'flat';
  /** Value and type exactly as the API sent them; sent back unchanged (Angular did). */
  raw?: { value: string | number | null; type: string | null };
}

export interface RecurrencePlan {
  id: number;
  title: string;
  days: number | null;
}

/** "Subscribe & save" promo for one or more products (Angular: recurring promo). */
export interface RecurringOffer {
  id: number;
  name: string;
  productIds: number[];
  startDate: string | null;
  firstOrder: OfferDiscount;
  recurring: OfferDiscount;
  plans: RecurrencePlan[];
}

/**
 * A shopper's choice to buy a product on a schedule. Field names match what
 * the cart/checkout endpoints expect inside `recurring_details`.
 */
export interface RecurringSelection {
  product_id: number;
  product_name: string | null;
  store_id: number | null;
  store_name: string | null;
  promo_id: number;
  recurrence_id: number;
  /** Plan title, e.g. "Weekly". */
  frequency: string;
  recurrence_days: number | null;
  start_date: string | null;
  first_order_value: number;
  first_order_type: OfferDiscount['type'];
  recurring_value: number;
  recurring_type: OfferDiscount['type'];
  /** API values for the request (missing on choices saved before this field existed). */
  first_order_raw?: OfferDiscount['raw'];
  recurring_raw?: OfferDiscount['raw'];
}
