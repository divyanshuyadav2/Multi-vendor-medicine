import { api } from '@/lib/api/client';
import { ENDPOINTS } from '@/lib/api/endpoints';
import type { ApiResponse } from '@/lib/api/types';
import { uniqueCards } from './cards';
import type { SavedCard } from './types';

interface CardsResponse extends ApiResponse {
  data?: SavedCard[] | { data?: SavedCard[] };
}

interface SetupIntentResponse extends ApiResponse {
  client_secret?: string;
}

export const paymentApi = {
  /** The user's saved cards (Stripe payment methods), duplicates removed. */
  cards: async () => {
    const response = await api.get<CardsResponse>(ENDPOINTS.payment.methods);
    const list = Array.isArray(response.data) ? response.data : (response.data?.data ?? []);
    return uniqueCards(list);
  },
  makeDefault: (paymentMethodId: string) => api.post(ENDPOINTS.payment.makeDefault, { payment_method_id: paymentMethodId }),
  remove: (paymentMethodId: string) => api.post(ENDPOINTS.payment.remove, { payment_method: paymentMethodId }),
  /** Client secret for stripe.confirmCardSetup (saving a card without paying). */
  setupIntent: async () => {
    const response = await api.get<SetupIntentResponse>(ENDPOINTS.checkout.setupIntent);
    if (!response.client_secret) throw new Error(response.message || 'Unable to load payment');
    return response.client_secret;
  },
};
