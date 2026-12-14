"use client";

import { Input } from "@/shared/ui/Input";
import { Switch } from "@/shared/ui/Switch";
import type { OpeningHour } from "./storeForm";

/** The week's opening hours: one row per day with an open switch and the opening and closing time. */
export function OpenHoursEditor({
  value,
  onChange,
  errors = [],
}: {
  value: OpeningHour[];
  onChange: (hours: OpeningHour[]) => void;
  /** The message to show under a day, by row. */
  errors?: (string | undefined)[];
}) {
  const change = (index: number, patch: Partial<OpeningHour>) =>
    onChange(value.map((h, i) => (i === index ? { ...h, ...patch } : h)));

  return (
    <ul className="divide-y divide-border rounded-md border border-border">
      {value.map((hour, index) => {
        const open = hour.status === "open";
        return (
          <li
            key={hour.day}
            className="grid items-center gap-3 px-4 py-3 sm:grid-cols-[8rem_auto_1fr_1fr]"
          >
            <span className="font-medium">{hour.day}</span>
            <span className="flex items-center gap-2">
              <Switch
                checked={open}
                onCheckedChange={(checked) => change(index, { status: checked ? "open" : "close" })}
                label={`${hour.day} open`}
              />
              <span className="w-14 text-sm text-muted">{open ? "Open" : "Closed"}</span>
            </span>
            <Input
              type="time"
              aria-label={`${hour.day} opens at`}
              value={hour.from}
              disabled={!open}
              onChange={(e) => change(index, { from: e.target.value })}
            />
            <Input
              type="time"
              aria-label={`${hour.day} closes at`}
              value={hour.to}
              disabled={!open}
              aria-invalid={errors[index] ? true : undefined}
              onChange={(e) => change(index, { to: e.target.value })}
            />
            {errors[index] && (
              <p role="alert" className="text-sm text-danger sm:col-span-4">
                {errors[index]}
              </p>
            )}
          </li>
        );
      })}
    </ul>
  );
}
