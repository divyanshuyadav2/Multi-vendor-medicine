"use client";

import { Download } from "lucide-react";
import { useMemo, useState } from "react";
import { ApexChart, useChartColors } from "@/shared/charts/ApexChart";
import { exportChart, type ChartFormat } from "@/shared/charts/exportChart";
import { Field } from "@/shared/forms/Field";
import { notify } from "@/shared/notify/notifier";
import { Button } from "@/shared/ui/Button";
import { NativeSelect } from "@/shared/ui/NativeSelect";
import { BreakdownCharts } from "./BreakdownCharts";
import { SummaryTiles } from "./SummaryTiles";
import {
  comparisonChart,
  comparisonCsvRows,
  emptyPeriods,
  formatMetric,
  isMoney,
  vendorChart,
} from "./chartData";
import type { ComparisonResult, MetricKey } from "./types";

const CHART_ID = "salesComparisonChart";
const FORMATS: ChartFormat[] = ["svg", "png", "pdf", "csv"];
const VENDOR_COLORS = [
  "#556ee6",
  "#34c38f",
  "#f1b44c",
  "#50a5f1",
  "#f46a6a",
  "#ffa500",
  "#20c997",
  "#e83e8c",
  "#a29bfe",
  "#74788d",
];
const TYPES = [
  { value: "line", label: "Line Chart" },
  { value: "bar", label: "Bar Chart" },
  { value: "area", label: "Area Chart" },
  { value: "scatter", label: "Scatter Chart" },
] as const;
type ChartType = (typeof TYPES)[number]["value"];

/** The result of a comparison: pick the metric and the kind of chart, see the totals, and download it. */
export function ComparisonChart({ result }: { result: ComparisonResult }) {
  const colors = useChartColors();
  const [metric, setMetric] = useState<MetricKey>("total_sales");
  const [type, setType] = useState<ChartType>("line");
  const perVendor = useMemo(() => vendorChart(result, metric), [result, metric]);
  const data = useMemo(
    () => perVendor ?? comparisonChart(result, metric),
    [perVendor, result, metric],
  );
  const label = result.metrics.find((m) => m.value === metric)?.label ?? metric;
  const byMonth = result.granularity === "month";
  // A scatter chart needs a number for each point on the horizontal axis (its position).
  const series =
    type === "scatter"
      ? data.series.map((s) => ({ ...s, data: s.data.map((v, i) => [i + 1, v]) }))
      : data.series;
  const download = (format: ChartFormat) =>
    exportChart(CHART_ID, format, "sales-comparison", comparisonCsvRows(result)).catch((e: Error) =>
      notify.toast.error(e.message),
    );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-wrap items-end gap-3">
          <Field label="Select Metric">
            <NativeSelect
              value={metric}
              onChange={(e) => setMetric(e.target.value as MetricKey)}
              className="w-60"
            >
              {result.metrics.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </NativeSelect>
          </Field>
          <Field label="Chart Type">
            <NativeSelect
              value={type}
              onChange={(e) => setType(e.target.value as ChartType)}
              className="w-48"
            >
              {TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </NativeSelect>
          </Field>
        </div>
        <div className="flex flex-wrap gap-2">
          {FORMATS.map((format) => (
            <Button key={format} size="sm" variant="outline" onClick={() => download(format)}>
              <Download className="size-4" aria-hidden /> {format.toUpperCase()}
            </Button>
          ))}
        </div>
      </div>

      <SummaryTiles result={result} />
      {emptyPeriods(result).map((p) => (
        <p
          key={p.index}
          role="status"
          className="rounded-md bg-surface-muted px-3 py-2 text-sm text-muted"
        >
          No sales in Period {p.index} ({p.from} to {p.to}), so it shows as zero.
        </p>
      ))}

      <ApexChart
        id={CHART_ID}
        key={type}
        type={type}
        label={`${label}: ${result.periods.length === 1 ? "one period" : "two periods compared"}`}
        series={series}
        options={{
          colors: perVendor ? VENDOR_COLORS : [colors.primary, colors.warning],
          stroke: { curve: "smooth", width: type === "bar" || type === "scatter" ? 0 : 3 },
          dataLabels: { enabled: false },
          legend: { position: perVendor ? "right" : "bottom", showForSingleSeries: true },
          plotOptions: { bar: { columnWidth: "55%", borderRadius: 3 } },
          xaxis:
            type === "scatter"
              ? {
                  type: "numeric",
                  tickAmount: Math.min(data.categories.length, 12),
                  title: { text: byMonth ? "Month" : "Day" },
                }
              : { categories: data.categories, title: { text: byMonth ? "Month" : "Day" } },
          yaxis: {
            title: { text: label },
            labels: {
              formatter: (v: number | null) =>
                v == null
                  ? ""
                  : isMoney(metric)
                    ? `$${Math.round(v).toLocaleString("en-US")}`
                    : String(Math.round(v)),
            },
          },
          // A hidden series (a click on its name in the legend) has no value to show.
          tooltip: {
            y: { formatter: (v: number | null) => (v == null ? "" : formatMetric(metric, v)) },
          },
        }}
      />
      <BreakdownCharts result={result} />
    </div>
  );
}
