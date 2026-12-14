import { http } from "@/core/auth";
import type { SavedCard } from "./types";

export const CARDS_KEY = "payment-methods";

interface Envelope {
  status: boolean;
  message?: string;
}

export async function fetchCards(signal?: AbortSignal): Promise<SavedCard[]> {
  const res = await http.get<Envelope & { data?: SavedCard[] }>("get/payment_method", { signal });
  if (!res.status) throw new Error(res.message ?? "The cards could not be loaded.");
  return res.data ?? [];
}

/** What the browser needs to save a card with Stripe: a one time secret and the (public) publishable key. */
export async function fetchSetup(signal?: AbortSignal) {
  const res = await http.get<Envelope & { client_secret?: string; publishable_key?: string }>(
    "payment/setup_intent",
    { signal },
  );
  if (!res.status || !res.client_secret)
    throw new Error(res.message ?? "Cards cannot be added right now.");
  if (!res.publishable_key)
    throw new Error("Cards cannot be added yet: the Stripe key is not set up.");
  return { clientSecret: res.client_secret, publishableKey: res.publishable_key };
}

export const removeCard = (paymentMethod: string) =>
  http.post<Envelope>("payment_method/remove", { payment_method: paymentMethod });

/** Change the cardholder, expiry and address of a saved card. The card number cannot change. */
export const updateCard = (input: {
  payment_method: string;
  name: string;
  exp_month: number;
  exp_year: number;
  line1: string;
  city: string;
  state: string;
  country: string;
  postal_code: string;
}) => http.post<Envelope>("payment_method/update", input);
