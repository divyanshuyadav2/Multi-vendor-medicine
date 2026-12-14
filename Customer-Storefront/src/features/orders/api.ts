import { api } from '@/lib/api/client';
import { ENDPOINTS } from '@/lib/api/endpoints';
import type { ApiResponse } from '@/lib/api/types';
import type { OrderDetail, OrderFilter, OrderItem, OrderPage, PaymentDetail, ReorderProduct } from './types';

interface OrdersResponse extends ApiResponse {
  data?: OrderItem[];
  total_counts?: number | string;
}

interface OrderDetailResponse extends ApiResponse {
  data?: OrderItem[];
  payment_detail?: PaymentDetail | null;
}

interface InvoiceResponse extends ApiResponse {
  invoice_url?: string;
}

interface ReorderResponse extends ApiResponse {
  data?: ReorderProduct[];
}

export interface OrdersQuery {
  filter: OrderFilter;
  /** Days back: 30, 90, 180 or 365. */
  days: number;
  page: number;
  pageSize: number;
}

export const ordersApi = {
  /** GET my-orders (Angular: ORDERS_LIST); `status` narrows the tab. */
  list: async ({ filter, days, page, pageSize }: OrdersQuery): Promise<OrderPage> => {
    const response = await api.get<OrdersResponse>(ENDPOINTS.orders.list, {
      items_per_page: pageSize,
      page,
      sort_by_data: days,
      ...(filter !== 'all' && { status: filter }),
    });
    return { items: Array.isArray(response.data) ? response.data : [], total: Number(response.total_counts) || 0 };
  },

  /** GET my-orders?keywords= (Angular: SEARCH_MY_ORDERS). */
  search: async (keywords: string): Promise<OrderItem[]> => {
    const response = await api.get<OrdersResponse>(ENDPOINTS.orders.list, { keywords });
    return Array.isArray(response.data) ? response.data : [];
  },

  /** GET order/detail/:orderId -> every item of the order and the payment. */
  detail: async (orderId: string): Promise<OrderDetail> => {
    const response = await api.get<OrderDetailResponse>(`${ENDPOINTS.orders.details}${encodeURIComponent(orderId)}`);
    return { items: Array.isArray(response.data) ? response.data : [], payment: response.payment_detail ?? null };
  },

  /** GET order/invoice/:orderId -> a link to the PDF. */
  invoiceUrl: async (orderId: string) => (await api.get<InvoiceResponse>(`${ENDPOINTS.orders.invoice}${encodeURIComponent(orderId)}`)).invoice_url ?? null,

  /** GET order/cancel/:itemId (Angular sent a GET). */
  cancel: (itemId: number) => api.get(`${ENDPOINTS.orders.cancel}${itemId}`),

  reorderProducts: async () => {
    const response = await api.get<ReorderResponse>(ENDPOINTS.orders.reorderProducts);
    return Array.isArray(response.data) ? response.data : [];
  },
};
