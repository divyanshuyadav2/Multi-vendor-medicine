import type {
  BreakdownRow,
  ComparisonPeriod,
  ComparisonResult,
  Dimension,
  MetricKey,
} from "./types";

export const DIMENSIONS: { id: Dimension; label: string }[] = [
  { id: "category", label: "Category" },
  { id: "vendor", label: "Vendor" },
  { id: "gender", label: "Gender" },
  { id: "age_group", label: "Age Group" },
  { id: "state", label: "State" },
  { id: "product", label: "Top Medicines" },
];

export type Measure = "sales" | "orders" | "units";
export const MEASURES: { id: Measure; label: string }[] = [
  { id: "sales", label: "Sales (₹)" },
  { id: "orders", label: "Orders" },
  { id: "units", label: "Units" },
];

/** The dimensions this result has (a vendor's has no "Vendor": they only see their own store). */
export const dimensionsOf = (result: ComparisonResult) =>
  DIMENSIONS.filter((d) => result.periods.some((p) => p.breakdowns[d.id]));

const rowsOf = (period: ComparisonPeriod, dimension: Dimension): BreakdownRow[] =>
  period.breakdowns[dimension] ?? [];

/** One pie or donut: the rows that have something in them. */
export function pieData(period: ComparisonPeriod, dimension: Dimension, measure: Measure) {
  const rows = rowsOf(period, dimension).filter((r) => r[measure] > 0);
  return { labels: rows.map((r) => r.label), series: rows.map((r) => r[measure]) };
}

/** Grouped bars: a bar for each period on every label, the biggest label first. */
export function barData(periods: ComparisonPeriod[], dimension: Dimension, measure: Measure) {
  const totals = new Map<string, number>();
  for (const p of periods)
    for (const r of rowsOf(p, dimension))
      totals.set(r.label, (totals.get(r.label) ?? 0) + r[measure]);
  const labels = [...totals.entries()]
    .filter(([, total]) => total > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([label]) => label);
  return {
    labels,
    series: periods.map((p) => ({
      name: `Period ${p.index}`,
      data: labels.map(
        (label) => rowsOf(p, dimension).find((r) => r.label === label)?.[measure] ?? 0,
      ),
    })),
  };
}

/** How much `now` differs from `before`, in percent; `null` when there is nothing to compare with. */
export function percentChange(before: number, now: number): number | null {
  return before === 0 ? null : Math.round(((now - before) / Math.abs(before)) * 1000) / 10;
}

/** A rise in these is bad news (cancellations), so the tile shows it in red. */
export const LOWER_IS_BETTER: MetricKey[] = [
  "cancelled_orders",
  "cancelled_amount",
  "cancelled_units",
];
