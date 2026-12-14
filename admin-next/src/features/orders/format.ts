/** An amount in rupees, the only currency Curemedz sells in. */
export { money } from "@/shared/utils/money";

/** Shown when a product has no picture, or its picture cannot be loaded. */
export const NO_IMAGE = "/images/noimage.jpg";

/**
 * A stored time as the old admin showed it (Angular `date: 'short'`, e.g. "10/16/26, 6:25 AM"). The server's
 * "YYYY-MM-DD HH:MM:SS" has no zone; like the old screens it is shown as written.
 */
export function shortDate(stamp: string | null | undefined): string {
  if (!stamp) return "—";
  const when = new Date(stamp.replace(" ", "T"));
  return Number.isNaN(when.getTime())
    ? stamp
    : when.toLocaleString("en-US", { dateStyle: "short", timeStyle: "short" });
}
