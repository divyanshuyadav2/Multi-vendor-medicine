import type { CardUpdate, SavedCard } from '@/features/payment/types';

export type { CardUpdate, SavedCard };
import type { CartItem, CartTotals } from '@/features/cart/types';

/** Values sent as `delivery_option` (Express's value really contains a space). */
export const DELIVERY_OPTIONS = [
  {
    value: 'regular_delivery',
    name: 'Regular Delivery',
    info: 'The delivery fee is determined by the distance (in km) our delivery personnel must travel to achieve the delivery of your items, beginning from the first point of pickup to the final delivery destination. The first 5 km are completely free. Every additional km or fraction of a km above 5 km will carry an added charge. Surcharges may apply for bad weather, bad terrain, off grid or unrecognizable destionations, and/or if the delivery personnel must go to more than 3 stores to retrieve all the purchased items',
  },
  {
    value: 'Express Delivery',
    name: 'Express Delivery',
    info: 'For an additional charge, you will receive your package within 30 to 60 minutes, weather and traffic permitting',
  },
  {
    value: 'self_pickup',
    name: 'Self-Pickup',
    info: 'In case your preference is for you or someone you authorize to pick-up the purchased items',
  },
] as const;

export type DeliveryOption = (typeof DELIVERY_OPTIONS)[number]['value'];

export const isSelfPickup = (option: DeliveryOption) => option === 'self_pickup';

export interface CheckoutAddress {
  id: number;
  full_name?: string;
  address?: string;
  address_1?: string;
  city?: string;
  is_default?: number | string;
}

/** A cart line as returned by `checkout` (only lines with checkout === '1' are shown). */
export interface CheckoutLine extends CartItem {
  original_price?: string | null;
  slug?: string | null;
}

export interface CheckoutData {
  addresses: CheckoutAddress[];
  lines: { cart_item: CheckoutLine; has_any_recurrence?: boolean | number }[];
  totals: CartTotals & { estimated_taxes_in_percentage?: string | number | null };
  theians: number;
}

/** Stripe PaymentMethod as the API returns it. */

export interface PaymentPreview {
  cards: SavedCard[];
  totals: CheckoutData['totals'];
  /** The server takes cash on delivery (`payment_method: 'cod'`). */
  cashOnDelivery: boolean;
}

/** The `payment_method` of a cash on delivery order. */
export const CASH_ON_DELIVERY = 'cod';

export interface SelfPickup {
  address_id: number;
  receiver?: string;
  receiver_email?: string;
  identification_no?: string;
  phone_number?: string;
  calling_code?: string;
  pickup_from?: string;
  pickup_to?: string;
}

export interface SelfPickupForm {
  receiver: string;
  identification_no: string;
  receiver_email: string;
  calling_code: string;
  phone_number: string;
  /** YYYY-MM-DD */
  pickup_date: string;
  /** HH:mm */
  pickup_from: string;
  pickup_to: string;
}
