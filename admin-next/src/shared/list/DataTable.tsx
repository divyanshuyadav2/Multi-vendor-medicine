"use client";

import { useT, useTranslateNode } from "@/core/i18n";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { cn } from "@/shared/utils/cn";
import type { SortDirection } from "./listParams";

export interface Column<T> {
  key: string;
  header: React.ReactNode;
  /** `index` is the row's position on the current page (Angular's S.No restarted on every page too). */
  cell: (row: T, index: number) => React.ReactNode;
  /** Server-side sort key (Angular `sortable="..."`). Leave unset for a non-sortable column. */
  sortKey?: string;
  className?: string;
}

export interface DataTableProps<T> {
  columns: Column<T>[];
  rows: T[];
  getRowId: (row: T) => string | number;
  sort?: { orderBy: string; orderTo: SortDirection };
  onSort?: (sortKey: string) => void;
  /** Shown when there are no rows, e.g. "No product attribute created yet". */
  emptyText?: string;
  /** True while a new page is loading. The old rows stay visible, slightly dimmed. */
  loading?: boolean;
  /** Less padding between columns, for tables with many columns. */
  dense?: boolean;
  /** Keep the cell values as saved when the page is translated (a list ticked in Language Settings). */
  keepValues?: boolean;
}

const ariaSort = (active: boolean, direction: SortDirection) =>
  active && direction ? (direction === "asc" ? "ascending" : "descending") : "none";

/** One table for every list page. All sorting and paging is server-side, so it only displays what it is given. */
export function DataTable<T>({
  columns,
  rows,
  getRowId,
  sort,
  onSort,
  emptyText = "No records found",
  loading,
  dense = false,
  keepValues = false,
}: DataTableProps<T>) {
  const t = useT();
  const tn = useTranslateNode();
  const padX = dense ? "px-2" : "px-4";
  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <table
        className={cn(
          "w-full border-collapse text-left transition-opacity",
          loading && "opacity-60",
        )}
        aria-busy={loading}
      >
        <thead className="bg-surface-muted text-heading">
          <tr>
            {columns.map((col) => {
              const active = !!col.sortKey && sort?.orderBy === col.sortKey;
              const direction = active ? sort!.orderTo : "";
              const Icon =
                direction === "asc" ? ArrowUp : direction === "desc" ? ArrowDown : ArrowUpDown;
              return (
                <th
                  key={col.key}
                  scope="col"
                  aria-sort={col.sortKey ? ariaSort(active, direction) : undefined}
                  className={cn(
                    "whitespace-nowrap border-b border-border py-3 text-sm font-semibold",
                    padX,
                    col.className,
                  )}
                >
                  {col.sortKey && onSort ? (
                    <button
                      type="button"
                      onClick={() => onSort(col.sortKey!)}
                      className="inline-flex items-center gap-1.5 hover:text-primary"
                    >
                      {tn(col.header)}
                      <Icon className={cn("size-3.5", !direction && "text-muted")} aria-hidden />
                    </button>
                  ) : (
                    tn(col.header)
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr
              key={getRowId(row)}
              className="border-b border-border last:border-b-0 hover:bg-surface-muted/50"
            >
              {columns.map((col) => (
                <td
                  key={col.key}
                  translate={keepValues ? "no" : undefined}
                  className={cn("py-3 align-middle", padX, col.className)}
                >
                  {col.cell(row, index)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length === 0 && !loading && (
        <p className="px-4 py-10 text-center text-muted">{t(emptyText)}</p>
      )}
    </div>
  );
}
