export type MetricKey =
  | "total_sales"
  | "total_orders"
  | "total_customers"
  | "total_units_sold"
  | "average_order_value"
  | "cancelled_orders"
  | "cancelled_amount"
  | "cancelled_units";

export type Figures = Record<MetricKey, number>;
export interface ComparisonPoint extends Figures {
  /** `2026-03-05` for a day, `2026-03` for a month. */
  date: string;
}
/** The parts of a period's sales: how much each category, vendor, gender... brought in. */
export type Dimension = "category" | "vendor" | "gender" | "age_group" | "state" | "product";
export interface BreakdownRow {
  label: string;
  sales: number;
  orders: number;
  units: number;
}
export interface ComparisonPeriod {
  index: number;
  from: string;
  to: string;
  points: ComparisonPoint[];
  totals: Figures;
  breakdowns: Partial<Record<Dimension, BreakdownRow[]>>;
  /** With `split_by_vendor`: the same points for each of the top vendors on their own. */
  vendor_series?: { vendor_id: number; name: string; points: ComparisonPoint[] }[];
}
/** `POST vendor/sales-comparison`: one entry for each period, with a point for every day or month. */
export interface ComparisonResult {
  granularity: "day" | "month";
  /** Whose sales these are: "All vendors" for an admin, "Your store only" for a vendor. */
  scope: string;
  metrics: { value: MetricKey; label: string }[];
  periods: ComparisonPeriod[];
}

export interface ComparisonRequest {
  granularity: "day" | "month";
  /** An admin can ask for a line for each vendor. */
  split_by_vendor?: boolean;
  periods: { from: string; to: string; filters: Record<string, unknown> }[];
}

/** What the filter lists hold. */
export interface Vendor {
  id: number;
  name: string;
  email: string;
}
export interface CustomerChoice {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
}
export interface ProductChoice {
  id: number;
  gtin: string;
  product_name: string;
}
export interface CategoryChoice {
  id: number;
  category_name: string;
}
export interface DistrictChoice {
  id: number;
  name: string;
}
export interface Demographics {
  age_groups: string[];
  genders: string[];
}
