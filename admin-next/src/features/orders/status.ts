/** The steps of an order, in order. A delivery goes through shipped; a pickup does not. */
const DELIVERY_FLOW = ["ordered", "packed", "shipped", "delivered"] as const;
const PICKUP_FLOW = ["ordered", "packed", "delivered"] as const;

export const STATUS_LABEL: Record<string, string> = {
  ordered: "Ordered",
  packed: "Packed",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

/** The status chips of the list. */
export const STATUS_FILTERS = ["ordered", "packed", "shipped", "delivered", "cancelled"] as const;

export const STATUS_TONE: Record<string, string> = {
  ordered: "bg-info/15 text-info",
  packed: "bg-warning/20 text-heading",
  shipped: "bg-primary/15 text-primary",
  delivered: "bg-success/15 text-success",
  cancelled: "bg-danger/15 text-danger",
};

export const statusLabel = (status: string) => STATUS_LABEL[status] ?? (status || "—");

/** An order that is delivered or cancelled cannot change any more. */
export const isFinal = (status: string) => status === "delivered" || status === "cancelled";

/** What an item can move to: the steps after its own, and cancelled (never back, as the backend also refuses). */
export function nextStatuses(status: string, selfPickup: boolean): string[] {
  if (isFinal(status)) return [];
  const flow: readonly string[] = selfPickup ? PICKUP_FLOW : DELIVERY_FLOW;
  const at = flow.indexOf(status);
  return [...flow.slice(at < 0 ? 0 : at + 1), "cancelled"];
}

/** The steps shown on the progress bar of the details page. */
export const timeline = (selfPickup: boolean) => (selfPickup ? PICKUP_FLOW : DELIVERY_FLOW);

/** Whether a step of the progress bar has been reached. */
export function stepDone(current: string, step: string, selfPickup: boolean): boolean {
  if (current === "cancelled") return false;
  const flow: readonly string[] = timeline(selfPickup);
  return flow.indexOf(current) >= flow.indexOf(step);
}
