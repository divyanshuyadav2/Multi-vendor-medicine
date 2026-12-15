/** Who a broadcast goes to. Admins pick `all` or `selected`; a retailer (or its staff) always sends to `followers`. */
export type Audience = "all" | "selected" | "followers";

/** One sent broadcast (`notification/broadcast/list`). Dates are ISO strings in UTC. */
export interface Broadcast {
  id: number;
  title: string;
  message: string;
  audience: Audience;
  store_id: number | null;
  store_name: string | null;
  recipient_count: number;
  sender_name: string | null;
  created_at: string | null;
}

/** A store the signed-in retailer or staff member may send to, with how many customers follow it. */
export interface BroadcastStore {
  store_id: number;
  store_name: string;
  follower_count: number;
}

/** A customer an admin can pick as a recipient (`notification/broadcast/customers`). */
export interface BroadcastCustomer {
  id: number;
  name: string | null;
  email: string | null;
  phone: string | null;
}

/** The body of `notification/broadcast/send`. */
export interface BroadcastPayload {
  title: string;
  message: string;
  audience: Audience;
  store_id?: number;
  customer_ids?: number[];
}
