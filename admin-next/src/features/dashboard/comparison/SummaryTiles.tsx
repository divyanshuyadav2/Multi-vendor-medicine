import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { cn } from "@/shared/utils/cn";
import { LOWER_IS_BETTER, percentChange } from "./breakdownData";
import { formatMetric } from "./chartData";
import type { ComparisonResult } from "./types";

/** Every figure of the period(s) at a glance; with two periods, how much the second differs from the first. */
export function SummaryTiles({ result }: { result: ComparisonResult }) {
  const [one, two] = result.periods;
  return (
    <div
      className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
      role="list"
      aria-label="Totals of the period"
    >
      {result.metrics.map((m) => {
        const change = two ? percentChange(one.totals[m.value], two.totals[m.value]) : null;
        const good =
          change === null ? null : LOWER_IS_BETTER.includes(m.value) ? change <= 0 : change >= 0;
        return (
          <div key={m.value} role="listitem" className="rounded-md border border-border p-3">
            <p className="text-xs text-muted">
              {m.label}
              {two ? " · Period 1" : ""}
            </p>
            <p className="text-lg font-semibold">{formatMetric(m.value, one.totals[m.value])}</p>
            {two && (
              <p className="mt-1 flex flex-wrap items-center gap-x-2 text-xs">
                <span className="text-muted">
                  Period 2:{" "}
                  <strong className="text-heading">
                    {formatMetric(m.value, two.totals[m.value])}
                  </strong>
                </span>
                {change !== null && (
                  <span
                    className={cn(
                      "inline-flex items-center font-medium",
                      good ? "text-success" : "text-danger",
                    )}
                  >
                    {change >= 0 ? (
                      <ArrowUpRight className="size-3.5" aria-hidden />
                    ) : (
                      <ArrowDownRight className="size-3.5" aria-hidden />
                    )}
                    {Math.abs(change)}%
                  </span>
                )}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}
