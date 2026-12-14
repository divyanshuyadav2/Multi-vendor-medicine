"use client";

import { useT } from "@/core/i18n";
import { NativeSelect } from "@/shared/ui/NativeSelect";
import { PER_PAGE_OPTIONS } from "./listParams";

/** Port of Angular `app-results-per-page` (10, 20, 50, 100, 200, 250). */
export function ResultsPerPage({
  value,
  onChange,
}: {
  value: number;
  onChange: (perPage: number) => void;
}) {
  const t = useT();
  return (
    <label className="inline-flex items-center gap-2 text-sm">
      <span className="text-muted">{t("Results per page")}</span>
      <NativeSelect value={value} onChange={(e) => onChange(Number(e.target.value))}>
        {PER_PAGE_OPTIONS.map((n) => (
          <option key={n} value={n}>
            {n}
          </option>
        ))}
      </NativeSelect>
    </label>
  );
}
