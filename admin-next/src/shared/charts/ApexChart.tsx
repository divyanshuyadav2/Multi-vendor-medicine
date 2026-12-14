"use client";

import type { ApexOptions } from "apexcharts";
import dynamic from "next/dynamic";
import { useSyncExternalStore, type ComponentProps } from "react";

// ApexCharts draws into the browser's DOM, so it is loaded in the browser only.
const Chart = dynamic(() => import("react-apexcharts"), {
  ssr: false,
  loading: () => <div className="h-72 animate-pulse rounded bg-surface-muted" aria-hidden />,
});

/** The theme's colours as hex codes (the chart library cannot read CSS variables). */
const FALLBACK = { primary: "#556ee6", success: "#34c38f", warning: "#f1b44c", danger: "#f46a6a" };
export type ChartColors = typeof FALLBACK;

let cached: ChartColors | undefined;
function readColors(): ChartColors {
  if (cached) return cached;
  const style = getComputedStyle(document.documentElement);
  cached = Object.fromEntries(
    Object.entries(FALLBACK).map(([name, fallback]) => [
      name,
      style.getPropertyValue(`--${name}`).trim() || fallback,
    ]),
  ) as ChartColors;
  return cached;
}
const subscribe = () => () => {};

export function useChartColors(): ChartColors {
  return useSyncExternalStore(subscribe, readColors, () => FALLBACK);
}

export interface ApexChartProps {
  /** The id the chart is exported by (an element id, and the name of the saved file). */
  id: string;
  type: ComponentProps<typeof Chart>["type"];
  series: ApexOptions["series"];
  options?: ApexOptions;
  height?: number;
  label: string;
}

/** One ApexChart (Angular `apx-chart`), described to screen readers by `label`. */
export function ApexChart({ id, type, series, options, height = 360, label }: ApexChartProps) {
  return (
    <div id={id} role="img" aria-label={label} dir="ltr">
      <Chart
        type={type}
        series={series}
        height={height}
        options={{
          ...options,
          chart: { id, toolbar: { show: false }, fontFamily: "inherit", ...options?.chart },
        }}
      />
    </div>
  );
}
