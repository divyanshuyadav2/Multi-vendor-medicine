import type { OrderItem, RecurringDetails, SelfPickup } from '../types';

export type DeliveryMode = 'regular_delivery' | 'Express Delivery' | 'self_pickup';

/** A subscription's plan as my-membership-orders sends it. */
export interface MembershipPlan extends RecurringDetails {
  recurrence_id?: number | string | null;
  first_order_type?: string;
  recurring_type?: string;
  delivery_option?: string;
  is_self_pickup?: boolean | number | string;
}

/** One subscription (an order item that repeats). */
export interface MembershipOrder extends Omit<OrderItem, 'recurring_details' | 'self_pickup'> {
  recurring_details?: MembershipPlan | MembershipPlan[] | null;
  subscription_status?: string | null;
  shipping_option?: string;
  payment_method_id?: string | null;
  card?: { id?: string } | null;
  self_pickup?: (SelfPickup & { address_id?: number | string; id?: number | string }) | null;
  pickup?: SelfPickup | null;
  order_summary?: Record<string, unknown> | null;
  payment_detail?: Record<string, unknown> | null;
  summary?: Record<string, unknown> | null;
  estimated_total?: string | number;
  sub_total?: string | number;
  discounts?: string | number;
}

/** Computed per card (Angular decorateOrder `_ui`). */
export interface CycleInfo {
  next: Date | null;
  daysLeft: number | null;
  /** 4–100, how far into the current cycle. */
  progress: number;
  /** What the recurring discount saves per delivery. */
  saving: number;
  cycle: number;
}

export interface MembershipStats {
  active: number;
  savingsPerCycle: number;
  monthlySavings: number;
  next: { date: Date; days: number; name: string } | null;
}

/** A plan the subscription can switch to (Angular recurrenceOptions). */
export interface PlanOption {
  recurrence_id: number | string;
  recurrence_title: string;
  recurrence_days?: number | null;
  first_order_value?: number | string | null;
  first_order_type?: string;
  recurring_value?: number | string | null;
  recurring_type?: string;
}

export interface MembershipUpdate {
  order_item_id: number;
  recurrence_id: number | string;
  quantity: number;
  delivery_option: DeliveryMode;
  delivery_type: DeliveryMode;
  shipping_option: DeliveryMode;
  is_self_pickup: 0 | 1;
  is_self_pickup_bool: boolean;
  self_pickup_flag: 0 | 1;
  address_id?: number;
  self_pickup?: Record<string, unknown>;
  payment_method_id?: string;
}
