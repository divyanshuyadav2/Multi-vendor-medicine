import type { SelfPickup } from '../types';
import type { CycleInfo, DeliveryMode, MembershipOrder, MembershipPlan, MembershipStats } from './types';

export const DELIVERY_MODES: { value: DeliveryMode; name: string }[] = [
  { value: 'regular_delivery', name: 'Regular Delivery' },
  { value: 'Express Delivery', name: 'Express Delivery' },
  { value: 'self_pickup', name: 'Self-Pickup' },
];

/** The plan, whether the API sent an object or a one-item array. */
export function planOf(order: MembershipOrder | null | undefined): MembershipPlan {
  const raw = order?.recurring_details;
  return (Array.isArray(raw) ? raw[0] : raw) ?? {};
}

export function pickupOf(order: MembershipOrder | null | undefined): SelfPickup & { address_id?: number | string; id?: number | string } {
  return order?.self_pickup || order?.self_pickup_address || order?.pickup_details || order?.pickup || {};
}

/** "225,006.00" -> 225006; other values ("free") unchanged (Angular toAmount). */
export function toAmount(value: unknown): number | string | null | undefined {
  if (typeof value !== 'string') return value as number | null | undefined;
  const cleaned = value.replace(/,/g, '').trim();
  return cleaned !== '' && !Number.isNaN(Number(cleaned)) ? Number(cleaned) : value;
}

export const num = (value: unknown) => Number(toAmount(value)) || 0;

/** "12.50" (two decimals, thousands separators like Angular's number pipe). */
export const money = (value: unknown) => num(value).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function formatDiscount(value: unknown, type: string | null | undefined) {
  if (value === null || value === undefined || value === '') return '—';
  const kind = String(type || 'percentage').toLowerCase();
  return kind === 'percentage' || kind === 'percent' ? `${value}% off` : `$${value} off`;
}

/* ---------- delivery mode, remembered for the session when the API leaves it out ---------- */

const OVERRIDE_KEY = 'mem_delivery_overrides';

type Override = { delivery_option: DeliveryMode; is_self_pickup: 0 | 1; self_pickup: Record<string, unknown> | null };

function readOverrides(): Record<string, Override> {
  try {
    return JSON.parse(window.sessionStorage.getItem(OVERRIDE_KEY) || '{}') as Record<string, Override>;
  } catch {
    return {};
  }
}

export function saveDeliveryOverride(orderId: number, mode: DeliveryMode, selfPickup: Record<string, unknown> | null) {
  const overrides = readOverrides();
  overrides[String(orderId)] = {
    delivery_option: mode,
    is_self_pickup: mode === 'self_pickup' ? 1 : 0,
    self_pickup: mode === 'self_pickup' ? selfPickup : null,
  };
  try {
    window.sessionStorage.setItem(OVERRIDE_KEY, JSON.stringify(overrides));
  } catch {
    // Storage blocked: the list shows what the API returns.
  }
}

/** The order with the delivery choice saved earlier this session (Angular mergeDeliveryOverride). */
export function withDeliveryOverride(order: MembershipOrder): MembershipOrder {
  if (typeof window === 'undefined') return order;
  const override = readOverrides()[String(order.id)];
  if (!override) return order;
  const pickup = Boolean(override.is_self_pickup);
  return {
    ...order,
    delivery_option: override.delivery_option,
    is_self_pickup: override.is_self_pickup,
    // Switched to delivery: old pickup details must not make it look like a pickup again (Angular read the override first).
    self_pickup: pickup ? ((override.self_pickup as MembershipOrder['self_pickup']) ?? order.self_pickup) : null,
    ...(!pickup && { self_pickup_address: null, pickup_details: null, pickup: null }),
  };
}

/** Regular, Express or self-pickup, from whichever field the API filled (Angular resolveDeliveryMode). */
export function deliveryModeOf(order: MembershipOrder | null | undefined): DeliveryMode {
  if (!order) return 'regular_delivery';
  const pickup = pickupOf(order);
  const plan = planOf(order);
  const raw = String(order.delivery_option || order.delivery_type || order.shipping_option || plan.delivery_option || '').trim();
  const option = raw.toLowerCase().replace(/[\s-]+/g, '_');
  const flag = order.is_self_pickup ?? plan.is_self_pickup;
  const isPickup =
    flag === true ||
    flag === 1 ||
    flag === '1' ||
    option === 'self_pickup' ||
    option === 'selfpickup' ||
    option === 'self_pick_up' ||
    Boolean(pickup.receiver || pickup.identification_no);
  if (isPickup) return 'self_pickup';
  if (option === 'express_delivery' || raw === 'Express Delivery' || option === 'express') return 'Express Delivery';
  return 'regular_delivery';
}

export function isCancelled(order: MembershipOrder | null | undefined) {
  if (!order) return false;
  const sub = String(order.subscription_status || '').toLowerCase();
  return sub === 'cancelled' || sub === 'canceled' || String(order.status || '').toLowerCase() === 'cancelled';
}

export const statusLabel = (order: MembershipOrder) => (isCancelled(order) ? 'cancelled' : String(order.status || ''));

const summaryOf = (order: MembershipOrder) =>
  (order.order_details || order.order_summary || order.payment_detail || order.summary || {}) as Record<string, unknown>;

/** What a delivery costs after discounts (Angular getPaidPrice). */
export function paidPrice(order: MembershipOrder | null | undefined) {
  if (!order) return '0.00';
  const summary = summaryOf(order);
  const total = summary.estimated_total ?? order.estimated_total ?? null;
  if (total !== null && total !== undefined) return num(total).toFixed(2);
  const sub = summary.sub_total ?? order.sub_total ?? null;
  if (sub !== null && sub !== undefined) return Math.max(0, num(sub) - num(summary.discounts ?? order.discounts ?? 0)).toFixed(2);
  return num(order.price || order.product?.price || 0).toFixed(2);
}

export interface OrderSummary {
  subTotal: number | string | null;
  delivery: number | string | null;
  discounts: number | string | null;
  discountType: string | null;
  taxes: number | string | null;
  estTotal: number | string | null;
  theians: number | string | null;
  isRecurring: boolean;
  firstDisc: number | string | null;
  nextDisc: number | string | null;
  itemsQty: number | string | null;
  recDetails: MembershipPlan[];
}

/** Price lines of one delivery, from whichever block the API sent (Angular getOrderSummary). */
export function orderSummary(order: MembershipOrder): OrderSummary {
  const od = (order.order_details ?? {}) as Record<string, unknown>;
  const pd = (order.price_details ?? {}) as Record<string, unknown>;
  const s = (order.order_summary || order.payment_detail || order.summary || {}) as Record<string, unknown>;
  const plan = planOf(order);
  const pick = (...values: unknown[]) => {
    const found = values.find((value) => value !== null && value !== undefined);
    return found === undefined ? null : (toAmount(found) ?? null);
  };
  const discounts = pick(od.discounts, pd.discount, s.discounts);
  const recDetails = Array.isArray(order.recurring_details) ? order.recurring_details : plan.recurrence_id ? [plan] : [];
  return {
    subTotal: pick(od.sub_total, pd.sub_total, s.sub_total),
    delivery: pick(od.delivery, s.delivery),
    discounts,
    discountType: (s.discountType as string | undefined) ?? null,
    taxes: pick(od.tax_value, s.tax_value),
    estTotal: pick(od.estimated_total, s.estimated_total),
    theians: pick(od.theians_used, s.theians_used),
    isRecurring: Boolean(order.is_recurring || order.order_is_recurring),
    firstDisc: plan.discount_phase === 'first_order' ? discounts : null,
    nextDisc: plan.discount_phase === 'recurring' ? discounts : null,
    itemsQty: (od.items_quantity as number | undefined) ?? (order.quantity as number | string | undefined) ?? null,
    recDetails,
  };
}

/** Next delivery date, days left, progress through the cycle and the saving (Angular decorateOrder). */
export function cycleInfo(order: MembershipOrder, today = new Date()): CycleInfo {
  const plan = planOf(order);
  const cycle = Number(plan.recurrence_days) || 0;
  const start = new Date(today);
  start.setHours(0, 0, 0, 0);
  let next: Date | null = plan.start_date ? new Date(String(plan.start_date).replace(/^(\d{4}-\d{2}-\d{2}) /, '$1T')) : null;
  if (next && !Number.isNaN(next.getTime())) {
    next.setHours(0, 0, 0, 0);
    if (cycle > 0) while (next < start) next.setDate(next.getDate() + cycle);
  } else {
    next = null;
  }
  const daysLeft = next ? Math.round((next.getTime() - start.getTime()) / 86400000) : null;
  const progress = cycle > 0 && daysLeft !== null ? Math.min(100, Math.max(4, ((cycle - daysLeft) / cycle) * 100)) : 0;
  const unit = Number.parseFloat(String(order.price || order.product?.price || 0)) || 0;
  const qty = Number(order.quantity) || 1;
  const value = Number.parseFloat(String(plan.recurring_value)) || 0;
  const percent = String(plan.recurring_type || 'percentage')
    .toLowerCase()
    .startsWith('percent');
  const saving = Number((percent ? (unit * qty * value) / 100 : value).toFixed(2));
  return { next, daysLeft, progress, saving, cycle };
}

export function buildStats(orders: MembershipOrder[]): MembershipStats {
  const active = orders.filter((order) => !isCancelled(order));
  let perCycle = 0;
  let monthly = 0;
  let next: MembershipStats['next'] = null;
  for (const order of active) {
    const info = cycleInfo(order);
    perCycle += info.saving;
    if (info.cycle > 0) monthly += info.saving * (30 / info.cycle);
    if (info.next && info.daysLeft !== null && info.daysLeft >= 0 && (!next || info.next < next.date)) {
      next = { date: info.next, days: info.daysLeft, name: order.product?.product_name || '' };
    }
  }
  return { active: active.length, savingsPerCycle: Number(perCycle.toFixed(2)), monthlySavings: Number(monthly.toFixed(2)), next };
}

/** "Today" / "Tomorrow" / "In 5 days". */
export function whenLabel(days: number, t: (key: string) => string) {
  if (days === 0) return t('Today');
  if (days === 1) return t('Tomorrow');
  return `${t('In')} ${days} ${t('days')}`;
}
