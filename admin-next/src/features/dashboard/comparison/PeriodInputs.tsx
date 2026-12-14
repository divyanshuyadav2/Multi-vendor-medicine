"use client";

import { useState } from "react";
import { Field } from "@/shared/forms/Field";
import { Input } from "@/shared/ui/Input";
import { NativeSelect } from "@/shared/ui/NativeSelect";
import { MONTHS, type ComparisonType, type PeriodInput } from "./periods";

/** The date fields of one period: a date range, a month and a year, or a year (the Angular "Date Range" buttons). */
export function PeriodInputs({
  title,
  type,
  value,
  onChange,
}: {
  title: string;
  type: ComparisonType;
  value: PeriodInput;
  onChange: (patch: Partial<PeriodInput>) => void;
}) {
  const [thisYear] = useState(() => new Date().getFullYear());
  const years = Array.from({ length: 6 }, (_, i) => thisYear - i);
  return (
    <fieldset className="space-y-2">
      <legend className="mb-1 text-sm font-semibold text-heading">{title}</legend>
      <div className="grid gap-3 sm:grid-cols-2">
        {type === "custom" && (
          <>
            <Field label="Start Date">
              <Input
                type="date"
                max={value.to || undefined}
                value={value.from}
                onChange={(e) => onChange({ from: e.target.value })}
              />
            </Field>
            <Field label="End Date">
              <Input
                type="date"
                min={value.from || undefined}
                value={value.to}
                onChange={(e) => onChange({ to: e.target.value })}
              />
            </Field>
          </>
        )}
        {type === "month" && (
          <Field label="Month">
            <NativeSelect
              className="w-full"
              value={value.month}
              onChange={(e) => onChange({ month: e.target.value })}
            >
              <option value="">Select month</option>
              {MONTHS.map((name, i) => (
                <option key={name} value={i + 1}>
                  {name}
                </option>
              ))}
            </NativeSelect>
          </Field>
        )}
        {type !== "custom" && (
          <Field label="Year">
            <NativeSelect
              className="w-full"
              value={value.year}
              onChange={(e) => onChange({ year: e.target.value })}
            >
              <option value="">Select year</option>
              {years.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </NativeSelect>
          </Field>
        )}
      </div>
    </fieldset>
  );
}
