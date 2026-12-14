import { describe, expect, it } from "vitest";
import { isoDay, presets, rangeProblem } from "./dateRange";

describe("quick date ranges", () => {
  const today = new Date(2026, 10, 25); // 25 November 2026

  it("work out from the given day", () => {
    const by = Object.fromEntries(presets(today).map((p) => [p.label, p.range]));
    expect(by["Today"]).toEqual({ from_date: "2026-11-25", to_date: "2026-11-25" });
    expect(by["Last 7 days"]).toEqual({ from_date: "2026-11-19", to_date: "2026-11-25" });
    expect(by["Last 30 days"]).toEqual({ from_date: "2026-10-27", to_date: "2026-11-25" });
    expect(by["This month"]).toEqual({ from_date: "2026-11-01", to_date: "2026-11-25" });
  });

  it("write the day in the user's own time zone", () => {
    expect(isoDay(new Date(2026, 0, 5, 23, 59))).toBe("2026-01-05");
  });
});

describe("a bad range", () => {
  it("is told why, and a good or half empty range is accepted", () => {
    expect(rangeProblem({ from_date: "2026-05-02", to_date: "2026-05-01" })).toMatch(
      /before the start/,
    );
    expect(rangeProblem({ from_date: "2025-01-01", to_date: "2026-11-01" })).toMatch(/366 days/);
    expect(rangeProblem({ from_date: "2026-05-01", to_date: "2026-05-01" })).toBe("");
    expect(rangeProblem({ from_date: "2026-05-01" })).toBe("");
    expect(rangeProblem({})).toBe("");
  });
});
