"use client";

import { useMutation } from "@tanstack/react-query";
import { Calendar, CalendarClock, CalendarDays, Eye, EyeOff, Play } from "lucide-react";
import { useState } from "react";
import { useSessionStore } from "@/core/auth";
import { notify } from "@/shared/notify/notifier";
import { Button } from "@/shared/ui/Button";
import { Card, CardBody } from "@/shared/ui/Card";
import { Loader } from "@/shared/ui/Loader";
import { cn } from "@/shared/utils/cn";
import { fetchComparison } from "./api";
import { ComparisonChart } from "./ComparisonChart";
import {
  buildRequest,
  EMPTY_FILTERS,
  EMPTY_PERIOD,
  type ComparisonType,
  type FilterState,
  type PeriodInput,
} from "./periods";
import { PeriodFilters } from "./PeriodFilters";
import { PeriodInputs } from "./PeriodInputs";

const TYPES = [
  { id: "custom", label: "Custom Dates", Icon: Calendar },
  { id: "month", label: "Month", Icon: CalendarDays },
  { id: "year", label: "Year", Icon: CalendarClock },
] as const;

/** The navy of the old admin's primary buttons. */
const NAVY = "bg-[#153450] text-white hover:bg-[#153450]/90";

/** Sales of one period, or of two side by side, with filters for each (Angular "Sales Matrics by Category"). */
export function ComparisonCard() {
  const userType = useSessionStore((s) => s.user?.user_type);
  const canPickVendors = userType === "admin" || userType === "sub_admin";
  const [type, setType] = useState<ComparisonType>("custom");
  const [withSecond, setWithSecond] = useState(false);
  // As in the old admin, an admin sees a line for each vendor unless they ask for everything as one.
  const [combine, setCombine] = useState(false);
  const [inputs, setInputs] = useState<[PeriodInput, PeriodInput]>([EMPTY_PERIOD, EMPTY_PERIOD]);
  const [filters, setFilters] = useState<[FilterState, FilterState]>([
    EMPTY_FILTERS,
    EMPTY_FILTERS,
  ]);
  const [problem, setProblem] = useState<string | null>(null);
  const comparison = useMutation({
    mutationFn: fetchComparison,
    onError: (e: Error) => notify.toast.error(e.message),
  });

  const setInput = (index: 0 | 1) => (patch: Partial<PeriodInput>) =>
    setInputs((current) =>
      index === 0
        ? [{ ...current[0], ...patch }, current[1]]
        : [current[0], { ...current[1], ...patch }],
    );
  const setFilter = (index: 0 | 1) => (patch: Partial<FilterState>) =>
    setFilters((current) =>
      index === 0
        ? [{ ...current[0], ...patch }, current[1]]
        : [current[0], { ...current[1], ...patch }],
    );

  function generate() {
    const built = buildRequest(type, inputs, filters, withSecond, canPickVendors && !combine);
    setProblem(built.ok ? null : built.message);
    if (built.ok) comparison.mutate(built.body);
  }

  return (
    <Card>
      <CardBody className="space-y-5">
        {comparison.isPending && <Loader />}
        <div>
          <h2 className="text-base font-semibold">Sales Metrics by Category</h2>
          <p className="text-sm text-muted">
            {canPickVendors
              ? "Showing the sales of all vendors in this country. Narrow them with the filters."
              : "Showing the sales of your store only."}{" "}
            {canPickVendors
              ? "Each vendor gets its own line: the ones you pick, or else 5 (the biggest sellers first)."
              : ""}{" "}
            Pick the dates, add filters, and press Generate.
          </p>
        </div>

        <div className="space-y-1">
          <span className="text-sm font-medium text-heading">Date Range</span>
          <div role="tablist" aria-label="Kind of comparison" className="flex gap-2">
            {TYPES.map(({ id, label, Icon }) => (
              <button
                key={id}
                role="tab"
                type="button"
                aria-selected={type === id}
                onClick={() => {
                  setType(id);
                  setProblem(null);
                }}
                className={cn(
                  "flex flex-1 items-center justify-center gap-1.5 rounded-md border px-3 py-2 text-sm",
                  type === id
                    ? "border-[#153450] bg-[#153450] text-white"
                    : "border-primary bg-surface text-primary hover:bg-primary hover:text-primary-foreground",
                )}
              >
                <Icon className="size-4" aria-hidden />
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <PeriodInputs title="Period 1" type={type} value={inputs[0]} onChange={setInput(0)} />
          {withSecond && (
            <PeriodInputs title="Period 2" type={type} value={inputs[1]} onChange={setInput(1)} />
          )}
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <PeriodFilters
            title="Period 1 Filters"
            value={filters[0]}
            onChange={setFilter(0)}
            canPickVendors={canPickVendors}
          />
          {withSecond && (
            <PeriodFilters
              title="Period 2 Filters"
              value={filters[1]}
              onChange={setFilter(1)}
              canPickVendors={canPickVendors}
            />
          )}
        </div>

        <div className="flex justify-center">
          <Button
            type="button"
            variant={withSecond ? "primary" : "outline"}
            size="sm"
            className={withSecond ? NAVY : "border-secondary text-secondary"}
            onClick={() => setWithSecond((on) => !on)}
          >
            {withSecond ? (
              <EyeOff className="size-4" aria-hidden />
            ) : (
              <Eye className="size-4" aria-hidden />
            )}
            {withSecond ? "Hide Period 2" : "Compare Period 2"}
          </Button>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button type="button" className={NAVY} onClick={generate} disabled={comparison.isPending}>
            <Play className="size-4" aria-hidden /> Generate
          </Button>
          {canPickVendors && (
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={combine}
                onChange={(e) => setCombine(e.target.checked)}
              />
              Combine all vendors into one line
            </label>
          )}
        </div>
        {problem && (
          <p role="alert" className="text-sm text-danger">
            {problem}
          </p>
        )}
        {comparison.isError && (
          <p role="alert" className="text-sm text-danger">
            {comparison.error.message}
          </p>
        )}

        {comparison.data && <ComparisonChart result={comparison.data} />}
      </CardBody>
    </Card>
  );
}
