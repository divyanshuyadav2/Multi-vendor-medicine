import { api } from '@/lib/api/client';
import { ENDPOINTS } from '@/lib/api/endpoints';
import type { ApiResponse } from '@/lib/api/types';
import type { MembershipOrder, MembershipUpdate } from './types';

interface MembershipResponse extends ApiResponse {
  data?: MembershipOrder[];
  records?: MembershipOrder[] | { data?: MembershipOrder[] };
  total_counts?: number | string;
  total?: number | string;
}

export const membershipApi = {
  /** GET my-membership-orders (Angular: MEMBERSHIP_ORDERS_LIST). */
  list: async ({ page, pageSize }: { page: number; pageSize: number }) => {
    const response = await api.get<MembershipResponse>(ENDPOINTS.orders.membershipList, { items_per_page: pageSize, page });
    const records = response.records;
    const list = response.data ?? (Array.isArray(records) ? records : records?.data) ?? [];
    const items = Array.isArray(list) ? list : [];
    return { items, total: Number(response.total_counts || response.total || items.length) || 0 };
  },

  skipNext: (orderItemId: number) => api.post(ENDPOINTS.orders.recurringSkipNext, { order_item_id: orderItemId }),

  cancel: (orderItemId: number) => api.post(ENDPOINTS.orders.recurringCancel, { order_item_id: orderItemId }),

  update: (body: MembershipUpdate) => api.post(ENDPOINTS.orders.updateMembership, body),

  /**
   * Expiry and billing details of a saved card (Angular's body). The server
   * also wants the id as `payment_method` (see checkoutApi.updateCard).
   */
  updateCard: (body: {
    payment_method_id: string;
    exp_month: number;
    exp_year: number;
    name: string;
    phone: string;
    address: { line1: string; line2: string | null; city: string; state: string; postal_code: string; country: string };
  }) => api.post(ENDPOINTS.payment.update, { ...body, payment_method: body.payment_method_id }),
};
