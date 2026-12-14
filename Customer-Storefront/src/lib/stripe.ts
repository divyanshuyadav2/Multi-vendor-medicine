import { loadStripe, type Stripe } from '@stripe/stripe-js';
import { env } from '@/config/env';

let stripePromise: Promise<Stripe | null> | null = null;

/** Stripe.js, loaded once on first use (null when no publishable key is configured). */
export function getStripe() {
  if (!env.stripePublishableKey) return Promise.resolve(null);
  stripePromise ??= loadStripe(env.stripePublishableKey);
  return stripePromise;
}
