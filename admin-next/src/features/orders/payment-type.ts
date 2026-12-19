const LABELS: Record<string, string> = { card: "Card", cod: "Cash on Delivery" };

/** How an order was paid, for people: "Card", "Cash on Delivery", or "—" when unknown. */
export function paymentTypeLabel(type: string | null | undefined): string {
  if (!type) return "—";
  return LABELS[type.toLowerCase()] ?? type;
}
