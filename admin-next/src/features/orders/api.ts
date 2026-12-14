import { http } from "@/core/auth";
import { legacyListFetcher } from "@/shared/list/legacyList";
import type { OrderDetail, OrderRow } from "./types";

export const ORDERS_KEY = "orders";

/** Status, store and date range are filters of the list, kept in the page address. */
export const ORDER_FILTERS = ["status", "store_id", "days"] as const;

export const fetchOrders = legacyListFetcher<OrderRow>("admin/orders/list");

interface Envelope {
  status: boolean;
  message?: string;
}

export async function fetchOrderDetail(customOrderId: string, signal?: AbortSignal) {
  const res = await http.get<OrderDetail & Envelope>(
    `admin/order-detail/${encodeURIComponent(customOrderId)}`,
    { signal },
  );
  if (!res.status) throw new Error(res.message ?? "Order not found");
  return res;
}

export const changeOrderStatus = ({ id, status }: { id: number; status: string }) =>
  http.post<Envelope>("order/change_status", { order_item_id: id, status });

/** A self pickup order is handed over with the code the customer shows (or the QR code that holds it). */
export const verifyPickupCode = ({ orderId, otp }: { orderId: string; otp: string }) =>
  http.post<Envelope>("self-pickup/verify-otp", { order_id: orderId, otp });
