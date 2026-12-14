import type { ComparisonResult, Figures, MetricKey } from "./types";

/** Amounts are shown with a dollar sign; the rest are counts. */
const MONEY: MetricKey[] = ["total_sales", "average_order_value", "cancelled_amount"];
export const isMoney = (metric: MetricKey) => MONEY.includes(metric);

export function formatMetric(metric: MetricKey, value: number): string {
  return isMoney(metric)
    ? `$${value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
    : value.toLocaleString("en-US");
}

const monthName = (key: string) =>
  new Date(Date.UTC(Number(key.slice(0, 4)), Number(key.slice(5, 7)) - 1, 1)).toLocaleString(
    "en-US",
    {
      month: "short",
      timeZone: "UTC",
    },
  );

export interface ComparisonChartData {
  categories: string[];
  series: { name: string; data: number[] }[];
}

/**
 * What the chart draws for one metric. Periods line up by position: day 1 against day 1, January against
 * January. The labels come from the longest period (a custom range can be longer than the other).
 */
export function comparisonChart(result: ComparisonResult, metric: MetricKey): ComparisonChartData {
  const longest = Math.max(0, ...result.periods.map((p) => p.points.length));
  const byMonth = result.granularity === "month";
  const reference = result.periods.find((p) => p.points.length === longest);
  return {
    categories: Array.from({ length: longest }, (_, i) =>
      byMonth ? monthName(reference?.points[i]?.date ?? "") : String(i + 1),
    ),
    series: result.periods.map((p) => ({
      name: `Period ${p.index} (${p.from} to ${p.to})`,
      data: p.points.map((point) => point[metric]),
    })),
  };
}

/**
 * A line for each vendor of each period ("Vendor - Period 1"), when the result was asked for by vendor. The periods
 * still line up by position, as in `comparisonChart`.
 */
export function vendorChart(
  result: ComparisonResult,
  metric: MetricKey,
): ComparisonChartData | null {
  if (!result.periods.some((p) => p.vendor_series?.length)) return null;
  const base = comparisonChart(result, metric);
  return {
    categories: base.categories,
    series: result.periods.flatMap((p) =>
      p.vendor_series?.length
        ? p.vendor_series.map((v) => ({
            name: `${v.name} - Period ${p.index}`,
            data: v.points.map((point) => point[metric]),
          }))
        : // A period nobody bought in still gets a line, so the legend shows it was compared.
          [{ name: `Period ${p.index} - no sales`, data: p.points.map(() => 0) }],
    ),
  };
}

/** One line for every point of every period, with all the metrics (for the CSV download). */
export function comparisonCsvRows(result: ComparisonResult): (string | number)[][] {
  const metrics = result.metrics;
  return [
    ["Period", "Date", ...metrics.map((m) => m.label)],
    ...result.periods.flatMap((p) =>
      p.points.map((point) => [
        `Period ${p.index}`,
        point.date,
        ...metrics.map((m) => point[m.value]),
      ]),
    ),
  ];
}

/** The period's total for a metric, for the line under the chart. */
export const totalOf = (totals: Figures, metric: MetricKey) => totals[metric];

/** The periods in which nothing was sold or cancelled, so the page can say so instead of showing a flat line. */
export const emptyPeriods = (result: ComparisonResult) =>
  result.periods.filter((p) => p.totals.total_orders === 0 && p.totals.cancelled_orders === 0);
