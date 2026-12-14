"use client";

import { useQuery } from "@tanstack/react-query";
import { Download } from "lucide-react";
import { useMemo, useState } from "react";
import { Field } from "@/shared/forms/Field";
import { ApexChart, useChartColors } from "@/shared/charts/ApexChart";
import { exportChart, type ChartFormat } from "@/shared/charts/exportChart";
import { notify } from "@/shared/notify/notifier";
import { Button } from "@/shared/ui/Button";
import { Card, CardBody } from "@/shared/ui/Card";
import { Input } from "@/shared/ui/Input";
import { Loader } from "@/shared/ui/Loader";
import { Tabs } from "@/shared/ui/Tabs";
import { money, wholeMoney } from "@/shared/utils/money";
import { DASHBOARD_KEY, fetchSalesTrend } from "./api";
import { chartCsvRows, chartData, PERIODS } from "./salesSeries";
import type { Period } from "./types";

const CHART_ID = "salesDataChart";
const FORMATS: ChartFormat[] = ["svg", "png", "pdf", "csv"];

/** Sales and cancelled amounts by week, month or year, with an optional date range and downloads (Angular "Sales Data"). */
export function SalesChartCard() {
  const colors = useChartColors();
  const [period, setPeriod] = useState<Period>("year");
  const [draft, setDraft] = useState({ start_date: "", end_date: "" });
  const [range, setRange] = useState(draft);
  const [year] = useState(() => new Date().getFullYear());
  const backwards = Boolean(
    draft.start_date && draft.end_date && draft.start_date > draft.end_date,
  );
  const trend = useQuery({
    queryKey: [DASHBOARD_KEY, "sales", range],
    queryFn: ({ signal }) => fetchSalesTrend(range, signal),
  });
  const data = useMemo(
    () => (trend.data ? chartData(trend.data, period, year) : null),
    [trend.data, period, year],
  );

  const download = (format: ChartFormat) =>
    data &&
    exportChart(CHART_ID, format, "sales-data", chartCsvRows(data)).catch((e: Error) =>
      notify.toast.error(e.message),
    );

  return (
    <Card>
      <CardBody className="space-y-4">
        {trend.isFetching && <Loader />}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold">Sales Data</h2>
          <Tabs tabs={PERIODS} value={period} onChange={setPeriod} label="Chart period" />
        </div>
        <form
          className="flex flex-wrap items-end gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (!backwards) setRange(draft);
          }}
        >
          <Field label="Start Date (Optional)">
            <Input
              type="date"
              max={draft.end_date || undefined}
              value={draft.start_date}
              onChange={(e) => setDraft({ ...draft, start_date: e.target.value })}
            />
          </Field>
          <Field label="End Date (Optional)">
            <Input
              type="date"
              min={draft.start_date || undefined}
              value={draft.end_date}
              onChange={(e) => setDraft({ ...draft, end_date: e.target.value })}
            />
          </Field>
          <Button type="submit" disabled={backwards}>
            Apply Filter
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              const none = { start_date: "", end_date: "" };
              setDraft(none);
              setRange(none);
            }}
          >
            Clear Filters
          </Button>
        </form>
        {backwards && (
          <p role="alert" className="text-sm text-danger">
            Start date cannot be after end date
          </p>
        )}
        {trend.isError && (
          <p role="alert" className="text-danger">
            {trend.error.message}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          {FORMATS.map((format) => (
            <Button
              key={format}
              size="sm"
              variant="outline"
              disabled={!data}
              onClick={() => download(format)}
            >
              <Download className="size-4" aria-hidden /> {format.toUpperCase()}
            </Button>
          ))}
        </div>
        {data && data.categories.length === 0 ? (
          <p className="py-16 text-center text-muted">No sales in this period</p>
        ) : (
          data && (
            <ApexChart
              id={CHART_ID}
              type="bar"
              label={`Sales and cancelled amounts by ${period}`}
              series={data.series}
              options={{
                chart: { stacked: true },
                colors: [colors.primary, colors.warning],
                plotOptions: { bar: { columnWidth: "35%", borderRadius: 3 } },
                dataLabels: { enabled: false },
                legend: { position: "bottom" },
                xaxis: { categories: data.categories },
                yaxis: {
                  labels: { formatter: (v: number) => wholeMoney(v) },
                },
                tooltip: { y: { formatter: (v: number) => money(v) } },
              }}
            />
          )
        )}
      </CardBody>
    </Card>
  );
}
