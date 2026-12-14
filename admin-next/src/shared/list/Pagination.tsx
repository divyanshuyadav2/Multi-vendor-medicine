"use client";

import { useT } from "@/core/i18n";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/shared/utils/cn";
import { describeRange, pageCount, pageWindow } from "./listParams";

const button =
  "inline-flex h-9 min-w-9 items-center justify-center rounded-md px-2 text-sm transition-colors hover:bg-surface-muted disabled:pointer-events-none disabled:opacity-40";

/** Replaces `ngb-pagination` and the hand-written "Showing x to y of z entries" block in 24 list templates. */
export function Pagination({
  page,
  perPage,
  total,
  onPageChange,
}: {
  page: number;
  perPage: number;
  total: number;
  onPageChange: (page: number) => void;
}) {
  const t = useT();
  if (total <= 0) return null; // Angular hid the footer when there were no records
  const count = pageCount(total, perPage);
  const range = describeRange(page, perPage, total);

  return (
    <div className="mt-4 flex flex-col items-center justify-between gap-3 sm:flex-row">
      <p role="status" className="text-sm text-muted">
        {t("Showing {from} to {to} of {total} entries", range)}
      </p>
      <nav aria-label="Pagination" className="flex items-center gap-1">
        <button
          type="button"
          className={button}
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          aria-label={t("Previous page")}
        >
          <ChevronLeft className="size-4" />
        </button>
        {pageWindow(page, count).map((item, i) =>
          item === "…" ? (
            <span key={`gap-${i}`} className="px-1 text-muted" aria-hidden>
              …
            </span>
          ) : (
            <button
              key={item}
              type="button"
              aria-current={item === page ? "page" : undefined}
              onClick={() => onPageChange(item)}
              className={cn(
                button,
                item === page && "bg-primary text-primary-foreground hover:bg-primary",
              )}
            >
              {item}
            </button>
          ),
        )}
        <button
          type="button"
          className={button}
          disabled={page >= count}
          onClick={() => onPageChange(page + 1)}
          aria-label={t("Next page")}
        >
          <ChevronRight className="size-4" />
        </button>
      </nav>
    </div>
  );
}
