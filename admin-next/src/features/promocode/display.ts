import { money } from "@/shared/utils/money";
import type { PromoCode } from "./types";

/** `2030-01-31 00:00:00` as `31-01-2030` (the old list showed dates this way). */
export function shortDate(stamp: string | null): string {
  if (!stamp) return "-";
  const [y, m, d] = stamp.slice(0, 10).split("-");
  return y && m && d ? `${d}-${m}-${y}` : "-";
}

/** `10%` for a percentage and `₹5.00` for a fixed amount. */
export function discountText(p: Pick<PromoCode, "type" | "value">): string {
  const n = Number(p.value);
  return p.type === "percentage" ? `${n}%` : money(n);
}

export const typeText = (type: PromoCode["type"]) =>
  type === "percentage" ? "Percentage" : "Fixed Amount";
