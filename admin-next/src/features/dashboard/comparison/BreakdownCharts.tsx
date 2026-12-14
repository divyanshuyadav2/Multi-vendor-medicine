"use client";

import { useState } from "react";
import { ApexChart, useChartColors } from "@/shared/charts/ApexChart";
import { Field } from "@/shared/forms/Field";
import { NativeSelect } from "@/shared/ui/NativeSelect";
import { Tabs } from "@/shared/ui/Tabs";
import { barData, dimensionsOf, MEASURES, pieData, type Measure } from "./breakdownData";
import type { ComparisonResult, Dimension } from "./types";

const KINDS = [
  { value: "donut", label: "Donut Chart" },
  { value: "pie", label: "Pie Chart" },
  { value: "bar", label: "Bar Chart" },
] as const;
type Kind = (typeof KINDS)[number]["value"];

/** Where the sales came from (by category, vendor, gender...) as a pie, a donut, or bars, for each period. */
export function BreakdownCharts({ result }: { result: ComparisonResult }) {
  const colors = useChartColors();
  const dimensions = dimensionsOf(result);
  const [dimension, setDimension] = useState<Dimension>(dimensions[0]?.id ?? "category");
  const [measure, setMeasure] = useState<Measure>("sales");
  const [kind, setKind] = useState<Kind>("donut");
  if (dimensions.length === 0) return null;
  const active = dimensions.some((d) => d.id === dimension) ? dimension : dimensions[0].id;
  const measureLabel = MEASURES.find((m) => m.id === measure)?.label ?? "";
  const money = measure === "sales";
  const show = (v: number) =>
    money
      ? `$${v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
      : v.toLocaleString("en-US");
  const palette = [
    colors.primary,
    colors.success,
    colors.warning,
    colors.danger,
    "#50a5f1",
    "#74788d",
    "#343a40",
    "#a78bfa",
  ];
  const bars = barData(result.periods, active, measure);
  const empty = bars.labels.length === 0;

  return (
    <section className="space-y-4" aria-label="Where the sales came from">
      <div>
        <h3 className="text-base font-semibold">Where the sales came from</h3>
        <p className="text-sm text-muted">
          Sold items only (cancelled orders are left out). The parts add up to the period total.
        </p>
      </div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <Tabs
          tabs={dimensions}
          value={active}
          onChange={setDimension}
          label="Break the sales down by"
        />
        <div className="flex flex-wrap gap-3">
          <Field label="Show">
            <NativeSelect
              value={measure}
              onChange={(e) => setMeasure(e.target.value as Measure)}
              className="w-40"
            >
              {MEASURES.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </NativeSelect>
          </Field>
          <Field label="Chart Type">
            <NativeSelect
              value={kind}
              onChange={(e) => setKind(e.target.value as Kind)}
              className="w-40"
            >
              {KINDS.map((k) => (
                <option key={k.value} value={k.value}>
                  {k.label}
                </option>
              ))}
            </NativeSelect>
          </Field>
        </div>
      </div>

      {empty ? (
        <p className="rounded-md border border-dashed border-border p-8 text-center text-sm text-muted">
          No sales in {result.periods.length === 1 ? "this period" : "these periods"} to break down.
        </p>
      ) : kind === "bar" ? (
        <ApexChart
          id="salesBreakdownChart"
          key={`bar-${active}-${measure}`}
          type="bar"
          label={`${measureLabel} by ${active}`}
          series={bars.series}
          options={{
            colors: [colors.primary, colors.warning],
            plotOptions: { bar: { horizontal: true, borderRadius: 3, barHeight: "65%" } },
            dataLabels: { enabled: false },
            legend: { position: "bottom" },
            xaxis: {
              categories: bars.labels,
              labels: {
                formatter: (v: string) =>
                  money
                    ? `$${Math.round(Number(v)).toLocaleString("en-US")}`
                    : String(Math.round(Number(v))),
              },
            },
            tooltip: { y: { formatter: (v: number | null) => (v == null ? "" : show(v)) } },
          }}
        />
      ) : (
        <div className={result.periods.length === 2 ? "grid gap-4 lg:grid-cols-2" : ""}>
          {result.periods.map((p) => {
            const pie = pieData(p, active, measure);
            return (
              <div key={p.index}>
                <p className="text-center text-sm font-medium">
                  Period {p.index} ({p.from} to {p.to})
                </p>
                {pie.series.length === 0 ? (
                  <p className="p-8 text-center text-sm text-muted">No sales in this period.</p>
                ) : (
                  <ApexChart
                    id={`salesBreakdown${p.index}`}
                    key={`${kind}-${active}-${measure}`}
                    type={kind}
                    height={340}
                    label={`${measureLabel} by ${active}, period ${p.index}`}
                    series={pie.series}
                    options={{
                      labels: pie.labels,
                      colors: palette,
                      legend: { position: "bottom" },
                      dataLabels: {
                        enabled: true,
                        formatter: (v: string | number | number[]) => `${Math.round(Number(v))}%`,
                      },
                      tooltip: {
                        y: { formatter: (v: number | null) => (v == null ? "" : show(v)) },
                      },
                    }}
                  />
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
