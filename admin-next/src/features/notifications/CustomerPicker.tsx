"use client";

import { useQuery } from "@tanstack/react-query";
import { Plus, Search, X } from "lucide-react";
import { useEffect, useState } from "react";
import { useT } from "@/core/i18n";
import { Button } from "@/shared/ui/Button";
import { Input } from "@/shared/ui/Input";
import { Spinner } from "@/shared/ui/Loader";
import { BROADCAST_CUSTOMERS_KEY, searchBroadcastCustomers } from "./api";
import { MAX_RECIPIENTS, MIN_SEARCH, type ChosenCustomer } from "./notificationForm";
import type { BroadcastCustomer } from "./types";

const SEARCH_DELAY_MS = 300;

const nameOf = (c: BroadcastCustomer) =>
  c.name?.trim() || c.email?.trim() || c.phone?.trim() || `#${c.id}`;

/** Waits until the typing stops before the value is used (one request per pause, not per key). */
function useDebounced(value: string, delay: number) {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return settled;
}

/** Search customers by name, email or phone and collect them as removable chips (an admin's "Selected customers"). */
export function CustomerPicker({
  value,
  onChange,
  invalid,
}: {
  value: ChosenCustomer[];
  onChange: (customers: ChosenCustomer[]) => void;
  invalid?: boolean;
}) {
  const t = useT();
  const [draft, setDraft] = useState("");
  const query = useDebounced(draft.trim(), SEARCH_DELAY_MS);
  const searching = query.length >= MIN_SEARCH;
  const results = useQuery({
    queryKey: [BROADCAST_CUSTOMERS_KEY, query],
    queryFn: ({ signal }) => searchBroadcastCustomers(query, 1, signal),
    enabled: searching,
  });

  const chosen = new Set(value.map((c) => c.id));
  const full = value.length >= MAX_RECIPIENTS;
  const add = (c: BroadcastCustomer) => {
    if (chosen.has(c.id) || full) return;
    onChange([...value, { id: c.id, name: nameOf(c) }]);
  };
  const remove = (id: number) => onChange(value.filter((c) => c.id !== id));

  return (
    <div className="space-y-3">
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted"
          aria-hidden
        />
        <Input
          type="search"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Search customers by name, email or phone"
          aria-label={t("Search customers")}
          aria-invalid={invalid || undefined}
          className="pl-9"
        />
      </div>

      <div className="max-h-64 overflow-y-auto rounded-md border border-border" aria-live="polite">
        {!searching ? (
          <p className="px-3 py-4 text-sm text-muted">
            {t("Type at least {count} characters to search.", { count: MIN_SEARCH })}
          </p>
        ) : results.isPending ? (
          <p className="flex items-center gap-2 px-3 py-4 text-sm text-muted">
            <Spinner className="size-4" /> {t("Searching customers…")}
          </p>
        ) : results.isError ? (
          <div className="flex items-center justify-between gap-2 px-3 py-4 text-sm text-danger">
            <span role="alert">{t("Could not search customers.")}</span>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => void results.refetch()}
            >
              Retry
            </Button>
          </div>
        ) : results.data.records.length === 0 ? (
          <p className="px-3 py-4 text-sm text-muted">{t("No customers found.")}</p>
        ) : (
          <ul aria-label={t("Search results")} className="divide-y divide-border">
            {results.data.records.map((c) => {
              const picked = chosen.has(c.id);
              const label = nameOf(c);
              return (
                <li key={c.id} className="flex items-center justify-between gap-3 px-3 py-2">
                  <span translate="no" className="min-w-0">
                    <span className="block truncate font-medium">{label}</span>
                    <span className="block truncate text-xs text-muted">
                      {[c.email, c.phone].filter(Boolean).join(" · ")}
                    </span>
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    variant={picked ? "ghost" : "outline-primary"}
                    disabled={picked || full}
                    onClick={() => add(c)}
                    aria-label={t("Add {name}", { name: label })}
                  >
                    {picked ? (
                      t("Added")
                    ) : (
                      <>
                        <Plus className="size-3.5" aria-hidden /> {t("Add")}
                      </>
                    )}
                  </Button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div>
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-sm">
          <span className="font-medium">
            {t("Selected customers: {count} of {max}", {
              count: value.length,
              max: MAX_RECIPIENTS,
            })}
          </span>
          {value.length > 0 && (
            <Button type="button" size="sm" variant="ghost" onClick={() => onChange([])}>
              Clear all
            </Button>
          )}
        </div>
        {full && (
          <p className="mb-2 text-xs text-warning">
            {t("You can select at most {max} customers.", { max: MAX_RECIPIENTS })}
          </p>
        )}
        {value.length === 0 ? (
          <p className="text-sm text-muted">{t("No customers selected yet.")}</p>
        ) : (
          <ul aria-label={t("Selected customers")} className="flex flex-wrap gap-2">
            {value.map((c) => (
              <li
                key={c.id}
                className="inline-flex items-center gap-2 rounded-full bg-primary px-3 py-1 text-sm font-medium text-primary-foreground"
              >
                <span translate="no">{c.name}</span>
                <button
                  type="button"
                  title={t("Remove")}
                  aria-label={t("Remove {name}", { name: c.name })}
                  onClick={() => remove(c.id)}
                >
                  <X className="size-3.5" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
