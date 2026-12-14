import { legacyListFetcher } from "@/shared/list/legacyList";

export const PAYMENT_HISTORY_KEY = "payment-history";

/** An admin can open a vendor's history with `?user_id=`; for everyone else it is their own. */
export const HISTORY_FILTERS = ["user_id"] as const;

export interface PaymentRecord {
  invoice_id: string | null;
  transaction_id: string | null;
  subscription_id: string | null;
  amount: string;
  currency: string | null;
  status: string | null;
  plan_nickname: string | null;
  plan_interval: string | null;
  invoice_url: string | null;
  invoice_pdf: string | null;
  paid_at: string | null;
  created_at: string | null;
}

export const fetchPaymentHistory = legacyListFetcher<PaymentRecord>("admin/payment-history");
