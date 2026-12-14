import type { VendorComment } from "./types";

type Section = VendorComment["type"];
interface Commented {
  type: Section;
  comment: string;
}

/** Comments gathered under the part of the application they are about, in order (Business, Bank, Tax, Verification). */
export function groupBySection<T extends Commented>(comments: T[]): [Section, T[]][] {
  const groups = new Map<Section, T[]>();
  for (const c of comments) groups.set(c.type, [...(groups.get(c.type) ?? []), c]);
  return [...groups.entries()].sort(([a], [b]) => a.localeCompare(b));
}

/** Where a comment is in its life: written, mailed to the vendor, answered, closed. */
export const COMMENT_STATUS = [
  { value: "0", label: "Mail Pending", tone: "text-warning" },
  { value: "1", label: "Waiting Reply", tone: "text-danger" },
  { value: "2", label: "In Review", tone: "text-info" },
  { value: "3", label: "Resolved", tone: "text-success" },
] as const;
