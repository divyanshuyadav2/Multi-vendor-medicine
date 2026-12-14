export interface SavedCard {
  id: string;
  brand: string;
  funding: string;
  last4: string;
  exp_month: number;
  exp_year: number;
  name: string | null;
  default: boolean;
  /** What Stripe holds with the card (the address shows under "Address" in the plan payment panel). */
  billing_details?: {
    name?: string | null;
    phone?: string | null;
    address?: Partial<
      Record<"line1" | "line2" | "city" | "state" | "country" | "postal_code", string | null>
    > | null;
  } | null;
}
