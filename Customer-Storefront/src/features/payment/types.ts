/** A Stripe PaymentMethod as `get/payment_method` / `payment_preview` list it. */
export interface SavedCard {
  id: string;
  is_default?: boolean | number | string;
  card?: { brand?: string; last4?: string; exp_month?: number; exp_year?: number; funding?: string };
  billing_details?: {
    name?: string | null;
    phone?: string | null;
    address?: {
      line1?: string | null;
      line2?: string | null;
      city?: string | null;
      state?: string | null;
      postal_code?: string | null;
      country?: string | null;
    };
  };
}

/** POST payment_method/update */
export interface CardUpdate {
  payment_method_id: string;
  exp_month: number;
  exp_year: number;
  name: string;
  phone: string;
  address: { line1: string; line2: string | null; city: string; state: string; postal_code: string; country: string };
  set_default: boolean;
}
