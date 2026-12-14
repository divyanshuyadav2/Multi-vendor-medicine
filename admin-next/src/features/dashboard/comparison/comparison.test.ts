import { barData, percentChange, pieData } from "./breakdownData";
import { describe, expect, it } from "vitest";
import {
  comparisonChart,
  comparisonCsvRows,
  emptyPeriods,
  formatMetric,
  vendorChart,
} from "./chartData";
import {
  buildRequest,
  EMPTY_FILTERS,
  EMPTY_PERIOD,
  lastDayOf,
  toApiFilters,
  windowOf,
  type PeriodInput,
} from "./periods";
import type { ComparisonPeriod, ComparisonPoint, ComparisonResult } from "./types";

const input = (patch: Partial<PeriodInput>): PeriodInput => ({ ...EMPTY_PERIOD, ...patch });
const BOTH = [EMPTY_FILTERS, EMPTY_FILTERS] as const;

describe("windowOf", () => {
  it("ends a month on its real last day, not always the 31st", () => {
    expect(lastDayOf(2026, 2)).toBe("2026-02-28");
    expect(lastDayOf(2024, 2)).toBe("2024-02-29");
    expect(lastDayOf(2026, 4)).toBe("2026-04-30");
    expect(lastDayOf(2026, 12)).toBe("2026-12-31");
    expect(windowOf("month", input({ month: "2", year: "2026" }))).toEqual({
      from: "2026-02-01",
      to: "2026-02-28",
    });
  });

  it("covers a whole year, a typed range, and nothing while it is not filled in", () => {
    expect(windowOf("year", input({ year: "2026" }))).toEqual({
      from: "2026-01-01",
      to: "2026-12-31",
    });
    expect(windowOf("custom", input({ from: "2026-03-01", to: "2026-03-09" }))).toEqual({
      from: "2026-03-01",
      to: "2026-03-09",
    });
    expect(windowOf("custom", input({ from: "2026-03-01" }))).toBeNull();
    expect(windowOf("month", input({ year: "2026" }))).toBeNull();
    expect(windowOf("year", input({}))).toBeNull();
  });
});

describe("toApiFilters", () => {
  it("leaves out what is empty and turns ids into numbers", () => {
    expect(toApiFilters(EMPTY_FILTERS)).toEqual({});
    expect(
      toApiFilters({
        ...EMPTY_FILTERS,
        vendorIds: ["3", "x"],
        categoryId: "7",
        ageGroup: "26-35",
        gender: "female",
        townshipId: "0",
      }),
    ).toEqual({ vendor_ids: [3], category_id: 7, age_group: "26-35", gender: "female" });
  });
});

describe("buildRequest", () => {
  it("compares a year month by month and the others day by day", () => {
    const year = buildRequest("year", [input({ year: "2026" }), EMPTY_PERIOD], BOTH, false);
    expect(year).toMatchObject({ ok: true, body: { granularity: "month" } });
    const custom = buildRequest(
      "custom",
      [input({ from: "2026-03-01", to: "2026-03-05" }), EMPTY_PERIOD],
      BOTH,
      false,
    );
    expect(custom).toMatchObject({
      ok: true,
      body: { granularity: "day", periods: [{ from: "2026-03-01" }] },
    });
  });

  it("sends the second period only when it is switched on, and asks for what is missing", () => {
    const two = [input({ month: "3", year: "2026" }), input({ month: "4", year: "2026" })] as const;
    const body = buildRequest("month", two, BOTH, true);
    expect(body.ok && body.body.periods.map((p) => p.to)).toEqual(["2026-03-31", "2026-04-30"]);
    expect(buildRequest("month", [two[0], EMPTY_PERIOD], BOTH, true)).toEqual({
      ok: false,
      message: "Please select the month and the year for Period 2.",
    });
    expect(buildRequest("custom", [EMPTY_PERIOD, EMPTY_PERIOD], BOTH, false)).toEqual({
      ok: false,
      message: "Please select the complete date range for Period 1.",
    });
    expect(
      buildRequest(
        "custom",
        [input({ from: "2026-03-09", to: "2026-03-01" }), EMPTY_PERIOD],
        BOTH,
        false,
      ),
    ).toEqual({
      ok: false,
      message: "Start date cannot be after end date.",
    });
  });
});

const point = (date: string, sales: number): ComparisonPoint => ({
  date,
  total_sales: sales,
  total_orders: 1,
  total_customers: 1,
  total_units_sold: 2,
  average_order_value: sales,
  cancelled_orders: 0,
  cancelled_amount: 0,
  cancelled_units: 0,
});
const totals = point("", 0);
const METRICS: ComparisonResult["metrics"] = [
  { value: "total_sales", label: "Total Sales" },
  { value: "total_orders", label: "Total Orders" },
];

describe("comparisonChart", () => {
  it("lines two periods up by position and labels the days by number", () => {
    const result: ComparisonResult = {
      granularity: "day",
      scope: "All vendors",
      metrics: METRICS,
      periods: [
        {
          index: 1,
          from: "2026-03-01",
          to: "2026-03-02",
          points: [point("2026-03-01", 5), point("2026-03-02", 7)],
          totals,
          breakdowns: {},
        },
        {
          index: 2,
          from: "2026-04-01",
          to: "2026-04-03",
          points: [point("2026-04-01", 1), point("2026-04-02", 2), point("2026-04-03", 3)],
          totals,
          breakdowns: {},
        },
      ],
    };
    const chart = comparisonChart(result, "total_sales");
    expect(chart.categories).toEqual(["1", "2", "3"]);
    expect(chart.series.map((s) => s.data)).toEqual([
      [5, 7],
      [1, 2, 3],
    ]);
    expect(chart.series[0].name).toBe("Period 1 (2026-03-01 to 2026-03-02)");
  });

  it("labels a year by month name and writes every metric to the CSV", () => {
    const result: ComparisonResult = {
      granularity: "month",
      scope: "All vendors",
      metrics: METRICS,
      periods: [
        {
          index: 1,
          from: "2026-01-01",
          to: "2026-02-28",
          points: [point("2026-01", 5), point("2026-02", 9)],
          totals,
          breakdowns: {},
        },
      ],
    };
    expect(comparisonChart(result, "total_orders").categories).toEqual(["Jan", "Feb"]);
    expect(comparisonCsvRows(result)).toEqual([
      ["Period", "Date", "Total Sales", "Total Orders"],
      ["Period 1", "2026-01", 5, 1],
      ["Period 1", "2026-02", 9, 1],
    ]);
  });

  it("shows money with a dollar sign and counts without", () => {
    expect(formatMetric("total_sales", 1234.5)).toBe("$1,234.50");
    expect(formatMetric("total_orders", 1234)).toBe("1,234");
  });
});

describe("breakdowns", () => {
  const row = (label: string, sales: number, orders = 1, units = 1) => ({
    label,
    sales,
    orders,
    units,
  });
  const period = (index: number, rows: ReturnType<typeof row>[]): ComparisonPeriod => ({
    index,
    from: "2026-03-01",
    to: "2026-03-31",
    points: [],
    totals,
    breakdowns: { category: rows },
  });

  it("drops the labels that sold nothing from a pie", () => {
    const pie = pieData(period(1, [row("Shoes", 30), row("Hats", 0)]), "category", "sales");
    expect(pie).toEqual({ labels: ["Shoes"], series: [30] });
  });

  it("lines two periods up on the same labels, the biggest first, with zero where one had no sales", () => {
    const bars = barData(
      [period(1, [row("Hats", 5), row("Shoes", 30)]), period(2, [row("Hats", 20)])],
      "category",
      "sales",
    );
    expect(bars.labels).toEqual(["Shoes", "Hats"]);
    expect(bars.series).toEqual([
      { name: "Period 1", data: [30, 5] },
      { name: "Period 2", data: [0, 20] },
    ]);
  });

  it("works out the change in percent, and nothing when the first period is zero", () => {
    expect(percentChange(200, 250)).toBe(25);
    expect(percentChange(200, 150)).toBe(-25);
    expect(percentChange(0, 10)).toBeNull();
  });
});

describe("vendorChart", () => {
  const period = (index: number, vendors: [string, number][]): ComparisonPeriod => ({
    index,
    from: "2026-03-01",
    to: "2026-03-02",
    points: [point("2026-03-01", 1), point("2026-03-02", 2)],
    totals,
    breakdowns: {},
    vendor_series: vendors.map(([name, sales], i) => ({
      vendor_id: i + 1,
      name,
      points: [point("2026-03-01", sales), point("2026-03-02", 0)],
    })),
  });

  it("has nothing to draw when the result was not asked for by vendor", () => {
    const plain: ComparisonResult = {
      granularity: "day",
      scope: "All vendors",
      metrics: METRICS,
      periods: [{ ...period(1, []), vendor_series: undefined }],
    };
    expect(vendorChart(plain, "total_sales")).toBeNull();
  });

  it("draws a line for each vendor of each period, named after both", () => {
    const result: ComparisonResult = {
      granularity: "day",
      scope: "All vendors",
      metrics: METRICS,
      periods: [
        period(1, [
          ["Ann", 5],
          ["Bo", 7],
        ]),
        period(2, [["Ann", 9]]),
      ],
    };
    expect(vendorChart(result, "total_sales")?.series).toEqual([
      { name: "Ann - Period 1", data: [5, 0] },
      { name: "Bo - Period 1", data: [7, 0] },
      { name: "Ann - Period 2", data: [9, 0] },
    ]);
  });
});

describe("emptyPeriods", () => {
  it("finds the periods with no orders at all", () => {
    const none = { ...totals, total_orders: 0 }; // (the shared `totals` has one order)
    const busy = { ...totals, total_orders: 3 };
    const result: ComparisonResult = {
      granularity: "day",
      scope: "All vendors",
      metrics: METRICS,
      periods: [
        { index: 1, from: "a", to: "b", points: [], totals: none, breakdowns: {} },
        { index: 2, from: "c", to: "d", points: [], totals: busy, breakdowns: {} },
      ],
    };
    expect(emptyPeriods(result).map((p) => p.index)).toEqual([1]);
  });
});
