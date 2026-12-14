import { describe, expect, it } from "vitest";
import { csvCell, toCsv } from "@/shared/charts/exportChart";
import { chartCsvRows, chartData } from "./salesSeries";
import type { SalesTrend } from "./types";

const trend: SalesTrend = {
  summary: {
    total_sales_amount: 0,
    total_cancelled_amount: 0,
    net_sales_amount: 0,
    cancellation_rate: 0,
  },
  by_year: {
    sales: [
      { year: "2025", sales_amount: 10, count: 1 },
      { year: "2026", sales_amount: 5, count: 1 },
    ],
    cancelled: [{ year: "2025", cancelled_amount: 3, count: 1 }],
  },
  by_month: {
    sales: [{ month: "2026-03", month_name: "March 2026", sales_amount: 7, count: 1 }],
    cancelled: [{ month: "2026-03", month_name: "March 2026", cancelled_amount: 2, count: 1 }],
  },
  by_week: {
    sales: [
      { week: "2025-W52", week_start: "", week_end: "", sales_amount: 1, count: 1 },
      { week: "2026-W10", week_start: "", week_end: "", sales_amount: 4, count: 1 },
    ],
    cancelled: [],
  },
};

describe("chartData", () => {
  it("lists every year with a missing cancelled amount as 0", () => {
    const data = chartData(trend, "year", 2026);
    expect(data.categories).toEqual(["2025", "2026"]);
    expect(data.series.map((s) => s.data)).toEqual([
      [10, 5],
      [3, 0],
    ]);
  });

  it("gives the twelve months of the year", () => {
    const data = chartData(trend, "month", 2026);
    expect(data.categories).toHaveLength(12);
    expect(data.series[0].data[2]).toBe(7);
    expect(data.series[1].data[2]).toBe(2);
    expect(data.series[0].data[0]).toBe(0);
  });

  it("keeps only the weeks of this year", () => {
    const data = chartData(trend, "week", 2026);
    expect(data.categories).toEqual(["2026-W10"]);
    expect(data.series[0].data).toEqual([4]);
  });

  it("writes one CSV line per series and period", () => {
    expect(chartCsvRows(chartData(trend, "year", 2026))).toHaveLength(1 + 4);
  });
});

describe("csv", () => {
  it("quotes commas and writes a formula as text", () => {
    expect(csvCell("a,b")).toBe('"a,b"');
    expect(csvCell("=SUM(A1)")).toBe("'=SUM(A1)");
    expect(csvCell(-5)).toBe("-5");
    expect(toCsv([["a", 1]])).toBe("a,1");
  });
});
