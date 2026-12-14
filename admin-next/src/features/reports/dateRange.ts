/** `YYYY-MM-DD` for a date, in the user's own time zone (toISOString would give the UTC day). */
export const isoDay = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

export interface DateRange {
  from_date: string;
  to_date: string;
}

/** The quick ranges next to the date fields, worked out from a given day (so they can be tested). */
export function presets(today: Date): { label: string; range: DateRange }[] {
  const back = (days: number) => {
    const d = new Date(today);
    d.setDate(d.getDate() - days);
    return isoDay(d);
  };
  const now = isoDay(today);
  return [
    { label: "Today", range: { from_date: now, to_date: now } },
    { label: "Last 7 days", range: { from_date: back(6), to_date: now } },
    { label: "Last 30 days", range: { from_date: back(29), to_date: now } },
    {
      label: "This month",
      range: {
        from_date: isoDay(new Date(today.getFullYear(), today.getMonth(), 1)),
        to_date: now,
      },
    },
  ];
}

/** Why a range cannot be used, or "" when it can. */
export function rangeProblem({ from_date, to_date }: Partial<DateRange>): string {
  if (from_date && to_date && to_date < from_date)
    return "The end date cannot be before the start date.";
  if (from_date && to_date) {
    const days = (Date.parse(to_date) - Date.parse(from_date)) / 86_400_000;
    if (days >= 366) return "A report covers at most 366 days.";
  }
  return "";
}
