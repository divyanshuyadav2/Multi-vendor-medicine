import { http } from "@/core/auth";
import type { Broadcast, BroadcastCustomer, BroadcastPayload, BroadcastStore } from "./types";

/** Role module that guards every page and call of this feature. */
export const NOTIFICATION_MODULE = "Notification Management";

/** Query keys. Sending or deleting refreshes the history. */
export const BROADCASTS_KEY = "notification-broadcasts";
export const BROADCAST_STORES_KEY = "notification-broadcast-stores";
export const BROADCAST_CUSTOMERS_KEY = "notification-broadcast-customers";

interface Envelope {
  status: boolean;
  message?: string;
}

/** `paginate` is an object here; older endpoints sent a one-item array, which is read too. */
type Paginate = { total_records?: number; current_page_records?: number };
const totalOf = (paginate: Paginate | Paginate[] | undefined) =>
  (Array.isArray(paginate) ? paginate[0] : paginate)?.total_records ?? 0;

function ensure<T extends Envelope>(res: T, fallback: string): T {
  if (!res.status) throw new Error(res.message || fallback);
  return res;
}

export interface BroadcastPage {
  records: Broadcast[];
  total: number;
}

export async function fetchBroadcasts(
  page: number,
  limit: number,
  signal?: AbortSignal,
): Promise<BroadcastPage> {
  const res = ensure(
    await http.get<Envelope & { records?: Broadcast[]; paginate?: Paginate | Paginate[] }>(
      "notification/broadcast/list",
      { params: { page, limit }, signal },
    ),
    "Could not load the sent notifications.",
  );
  return { records: res.records ?? [], total: totalOf(res.paginate) };
}

export async function fetchBroadcastStores(signal?: AbortSignal): Promise<BroadcastStore[]> {
  const res = ensure(
    await http.get<Envelope & { records?: BroadcastStore[] }>("notification/broadcast/stores", {
      signal,
    }),
    "Could not load your stores.",
  );
  return res.records ?? [];
}

export async function searchBroadcastCustomers(
  q: string,
  page = 1,
  signal?: AbortSignal,
): Promise<{ records: BroadcastCustomer[]; total: number }> {
  const res = ensure(
    await http.get<Envelope & { records?: BroadcastCustomer[]; paginate?: Paginate | Paginate[] }>(
      "notification/broadcast/customers",
      { params: { q, page }, signal },
    ),
    "Could not search customers.",
  );
  return { records: res.records ?? [], total: totalOf(res.paginate) };
}

export const sendBroadcast = (payload: BroadcastPayload) =>
  http.post<Envelope & { recipient_count?: number; broadcast_id?: number }>(
    "notification/broadcast/send",
    payload,
  );

export const deleteBroadcast = (id: number) =>
  http.post<Envelope>(`notification/broadcast/delete/${id}`);
