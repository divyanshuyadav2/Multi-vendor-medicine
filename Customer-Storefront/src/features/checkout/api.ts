import { api } from '@/lib/api/client';
import { ENDPOINTS } from '@/lib/api/endpoints';
import type { ApiResponse } from '@/lib/api/types';
import { extractTheians } from '@/features/cart/utils';
import { uniqueCards } from '@/features/payment/cards';
import type { CardUpdate, CheckoutData, DeliveryOption, PaymentPreview, SavedCard, SelfPickup, SelfPickupForm } from './types';

/** `{ is_recurring, discount_phase, recurring_details }`, built by features/recurring/utils. */
export type RecurringPayload = Record<string, unknown>;

interface CheckoutResponse extends ApiResponse {
  records?: {
    address?: CheckoutData['addresses'];
    cart?: CheckoutData['lines'];
    order_details?: CheckoutData['totals'];
  };
}

interface PreviewResponse extends ApiResponse {
  payment_method?: SavedCard[];
  cash_on_delivery?: boolean;
  records?: { order_details?: CheckoutData['totals'] };
}

interface SelfPickupResponse extends ApiResponse {
  self_pickup_address?: (Partial<SelfPickup> & { id?: number }) | null;
  address_id?: number;
}

export interface PlaceOrderRequest extends RecurringPayload {
  address_id: number;
  /** estimated_total from the payment preview, as sent. */
  total_amount: string;
  is_self_pickup: 0 | 1;
  payment_method: string;
  payment_intent_id: string;
  save_card: boolean;
}

export interface PlaceOrderResponse extends ApiResponse {
  requires_action?: boolean;
  payment_intent_client_secret?: string;
  cart_items_count?: number;
}

const isCheckedOut = (value: unknown) => value === 1 || value === '1' || value === true || value === 'true';

export const checkoutApi = {
  /** Addresses, the lines going to checkout and the totals. `productId` = Buy Now. */
  load: async (productId: string | null, recurring: RecurringPayload): Promise<CheckoutData> => {
    const response = await api.post<CheckoutResponse>(ENDPOINTS.checkout.checkout, { product_id: productId ?? '', ...recurring });
    const records = response.records ?? {};
    return {
      addresses: records.address ?? [],
      lines: (records.cart ?? []).filter((row) => row.cart_item?.product_id && isCheckedOut(row.cart_item.checkout)),
      totals: records.order_details ?? {},
      // Angular: extractAvailableTheians(response), used when above 0.
      theians: extractTheians(response as unknown as Record<string, unknown>),
    };
  },

  /** Final totals for a delivery choice, plus the shopper's saved cards. */
  preview: async (body: { delivery_option: DeliveryOption; address_id: number; product_id?: string } & RecurringPayload): Promise<PaymentPreview> => {
    const response = await api.post<PreviewResponse>(ENDPOINTS.checkout.paymentPreview, body);
    return {
      cards: uniqueCards(response.payment_method),
      totals: response.records?.order_details ?? {},
      cashOnDelivery: response.cash_on_delivery === true,
    };
  },

  selfPickup: async (): Promise<SelfPickup | null> => {
    const response = await api.get<SelfPickupResponse>(ENDPOINTS.checkout.getSelfPickup);
    const saved = response.self_pickup_address;
    const id = saved?.address_id ?? saved?.id ?? response.address_id;
    return id ? { ...saved, address_id: Number(id) } : null;
  },

  saveSelfPickup: (form: SelfPickupForm) => api.post<ApiResponse & { address_id?: number }>(ENDPOINTS.checkout.addSelfPickup, form),

  makeDefaultCard: (paymentMethodId: string) => api.post(ENDPOINTS.payment.makeDefault, { payment_method_id: paymentMethodId }),
  removeCard: (paymentMethodId: string) => api.post(ENDPOINTS.payment.remove, { payment_method: paymentMethodId }),
  /**
   * The server validates the card id as `payment_method` (like payment_method/remove) and rejects the
   * request without it ("The payment method field is required."). Angular sent only `payment_method_id`,
   * so both names are sent.
   */
  updateCard: (update: CardUpdate) => api.post(ENDPOINTS.payment.update, { ...update, payment_method: update.payment_method_id }),

  placeOrder: (body: PlaceOrderRequest) => api.post<PlaceOrderResponse>(ENDPOINTS.checkout.placeOrder, body),
};
