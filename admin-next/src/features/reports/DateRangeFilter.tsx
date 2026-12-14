"use client";

import { useState } from "react";
import { Field } from "@/shared/forms/Field";
import { Button } from "@/shared/ui/Button";
import { Input } from "@/shared/ui/Input";
import { presets, rangeProblem, type DateRange } from "./dateRange";

/** The date range of a report: two dates and quick ranges. Empty dates mean "this month so far". */
function RangeFields({
  value,
  onChange,
}: {
  value: Partial<DateRange>;
  onChange: (range: DateRange) => void;
}) {
  const [today] = useState(() => new Date());
  // What is typed (the page re-creates this when the address changes), so a wrong range stays on screen with its message instead of silently doing nothing.
  const [draft, setDraft] = useState({
    from_date: value.from_date ?? "",
    to_date: value.to_date ?? "",
  });
  const problem = rangeProblem(draft);
  const set = (patch: Partial<DateRange>) => {
    const next = { ...draft, ...patch };
    setDraft(next);
    if (!rangeProblem(next)) onChange(next);
  };
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-end gap-3">
        <Field label="From">
          <Input
            type="date"
            max={draft.to_date || undefined}
            value={draft.from_date}
            onChange={(e) => set({ from_date: e.target.value })}
          />
        </Field>
        <Field label="To">
          <Input
            type="date"
            min={draft.from_date || undefined}
            value={draft.to_date}
            onChange={(e) => set({ to_date: e.target.value })}
          />
        </Field>
        {presets(today).map((p) => (
          <Button key={p.label} variant="outline" size="sm" onClick={() => onChange(p.range)}>
            {p.label}
          </Button>
        ))}
      </div>
      {problem && (
        <p role="alert" className="text-sm text-danger">
          {problem}
        </p>
      )}
    </div>
  );
}

export function DateRangeFilter(props: {
  value: Partial<DateRange>;
  onChange: (range: DateRange) => void;
}) {
  return <RangeFields key={`${props.value.from_date}|${props.value.to_date}`} {...props} />;
}
