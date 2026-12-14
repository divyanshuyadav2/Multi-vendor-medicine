import type { ComparisonRequest } from "./types";

export type ComparisonType = "custom" | "month" | "year";

/** What is typed for one period. Which fields count depends on the kind of comparison. */
export interface PeriodInput {
  from: string;
  to: string;
  /** 1 to 12 */
  month: string;
  year: string;
}
export const EMPTY_PERIOD: PeriodInput = { from: "", to: "", month: "", year: "" };

/** The filters of one period, as the form holds them (text and lists of text). */
export interface FilterState {
  vendorIds: string[];
  customerIds: string[];
  productIds: string[];
  categoryId: string;
  subcategoryId: string;
  ageGroup: string;
  gender: string;
  districtId: string;
  townshipId: string;
}
export const EMPTY_FILTERS: FilterState = {
  vendorIds: [],
  customerIds: [],
  productIds: [],
  categoryId: "",
  subcategoryId: "",
  ageGroup: "",
  gender: "",
  districtId: "",
  townshipId: "",
};

export const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const pad = (n: number) => String(n).padStart(2, "0");

/** The real last day of a month (the Angular dashboard always wrote the 31st). */
export function lastDayOf(year: number, month: number): string {
  return `${year}-${pad(month)}-${pad(new Date(Date.UTC(year, month, 0)).getUTCDate())}`;
}

/** The first and last day a period covers, or null while it is not filled in. */
export function windowOf(
  type: ComparisonType,
  input: PeriodInput,
): { from: string; to: string } | null {
  if (type === "custom") return input.from && input.to ? { from: input.from, to: input.to } : null;
  const year = Number(input.year);
  if (!year) return null;
  if (type === "year") return { from: `${year}-01-01`, to: `${year}-12-31` };
  const month = Number(input.month);
  return month >= 1 && month <= 12
    ? { from: `${year}-${pad(month)}-01`, to: lastDayOf(year, month) }
    : null;
}

/** The filters the server understands: whatever is empty is left out, ids become numbers. */
export function toApiFilters(f: FilterState): Record<string, unknown> {
  const ids = (list: string[]) => list.map(Number).filter((n) => n > 0);
  const id = (value: string) => (Number(value) > 0 ? Number(value) : undefined);
  const entries: [string, unknown][] = [
    ["vendor_ids", ids(f.vendorIds)],
    ["customer_ids", ids(f.customerIds)],
    ["product_ids", ids(f.productIds)],
    ["category_id", id(f.categoryId)],
    ["subcategory_id", id(f.subcategoryId)],
    ["age_group", f.ageGroup || undefined],
    ["gender", f.gender || undefined],
    ["district_id", id(f.districtId)],
    ["township_id", id(f.townshipId)],
  ];
  return Object.fromEntries(
    entries.filter(([, v]) => v !== undefined && !(Array.isArray(v) && v.length === 0)),
  );
}

const NAMES = ["Period 1", "Period 2"] as const;
const MISSING: Record<ComparisonType, string> = {
  custom: "select the complete date range",
  month: "select the month and the year",
  year: "select the year",
};

export type BuildResult = { ok: true; body: ComparisonRequest } | { ok: false; message: string };

/** The request for the server, or what is missing. Year compares month by month; the others day by day. */
export function buildRequest(
  type: ComparisonType,
  inputs: readonly [PeriodInput, PeriodInput],
  filters: readonly [FilterState, FilterState],
  withSecond: boolean,
  splitByVendor = false,
): BuildResult {
  const periods: ComparisonRequest["periods"] = [];
  for (const index of withSecond ? [0, 1] : [0]) {
    const span = windowOf(type, inputs[index]);
    if (!span) return { ok: false, message: `Please ${MISSING[type]} for ${NAMES[index]}.` };
    if (span.from > span.to) return { ok: false, message: "Start date cannot be after end date." };
    periods.push({ ...span, filters: toApiFilters(filters[index]) });
  }
  return {
    ok: true,
    body: {
      granularity: type === "year" ? "month" : "day",
      periods,
      ...(splitByVendor ? { split_by_vendor: true } : {}),
    },
  };
}
