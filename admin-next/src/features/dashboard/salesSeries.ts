import type { ChartData, Period, SalesTrend } from "./types";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const PERIODS: { id: Period; label: string }[] = [
  { id: "week", label: "Week" },
  { id: "month", label: "Month" },
  { id: "year", label: "Year" },
];

/** The amount in a row of a series, found by the same key in the other series (0 when nothing was lost that day). */
function lookup<T extends { sales_amount?: number; cancelled_amount?: number }>(
  rows: T[],
  key: (row: T) => string,
  amount: "sales_amount" | "cancelled_amount",
) {
  return new Map(rows.map((r) => [key(r), r[amount] ?? 0]));
}

/**
 * What the sales chart draws for a period (Angular `processSalesData`): every year there is data for, the twelve months
 * of this year, or the weeks of this year. Each has a sales and a cancelled amount.
 */
export function chartData(trend: SalesTrend, period: Period, year: number): ChartData {
  const name = ["Sales Amount", "Cancelled Amount"];
  if (period === "year") {
    const years = [
      ...new Set([...trend.by_year.sales, ...trend.by_year.cancelled].map((r) => r.year)),
    ].sort();
    const sales = lookup(trend.by_year.sales, (r) => r.year, "sales_amount");
    const lost = lookup(trend.by_year.cancelled, (r) => r.year, "cancelled_amount");
    return {
      categories: years,
      series: [
        { name: name[0], data: years.map((y) => sales.get(y) ?? 0) },
        { name: name[1], data: years.map((y) => lost.get(y) ?? 0) },
      ],
    };
  }
  if (period === "month") {
    const sales = lookup(trend.by_month.sales, (r) => r.month, "sales_amount");
    const lost = lookup(trend.by_month.cancelled, (r) => r.month, "cancelled_amount");
    const keys = MONTHS.map((_, i) => `${year}-${String(i + 1).padStart(2, "0")}`);
    return {
      categories: MONTHS,
      series: [
        { name: name[0], data: keys.map((k) => sales.get(k) ?? 0) },
        { name: name[1], data: keys.map((k) => lost.get(k) ?? 0) },
      ],
    };
  }
  const weeks = [
    ...new Set([...trend.by_week.sales, ...trend.by_week.cancelled].map((r) => r.week)),
  ]
    .filter((w) => w.startsWith(`${year}-`))
    .sort();
  const sales = lookup(trend.by_week.sales, (r) => r.week, "sales_amount");
  const lost = lookup(trend.by_week.cancelled, (r) => r.week, "cancelled_amount");
  return {
    categories: weeks,
    series: [
      { name: name[0], data: weeks.map((w) => sales.get(w) ?? 0) },
      { name: name[1], data: weeks.map((w) => lost.get(w) ?? 0) },
    ],
  };
}

/** The rows of the chart's CSV file: one line for every series and period. */
export function chartCsvRows(data: ChartData): (string | number)[][] {
  return [
    ["Period", "Series", "Value"],
    ...data.series.flatMap((s) => s.data.map((value, i) => [data.categories[i], s.name, value])),
  ];
}
