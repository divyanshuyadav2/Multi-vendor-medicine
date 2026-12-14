"use client";

import * as Popover from "@radix-ui/react-popover";
import { Check, ChevronDown, Search, X } from "lucide-react";
import { useId, useMemo, useState } from "react";
import { useFieldControl } from "@/shared/forms/Field";
import { cn } from "@/shared/utils/cn";
import { matchesQuery, type ComboboxOption } from "./Combobox";

/** What the button shows: the "all" text when nothing is picked, the one label, or how many. */
export function selectionSummary(
  options: ComboboxOption[],
  values: string[],
  allLabel: string,
): string {
  if (values.length === 0) return allLabel;
  if (values.length === 1) return options.find((o) => o.value === values[0])?.label ?? allLabel;
  return `${values.length} selected`;
}

/**
 * A searchable list where several options can be ticked (the checkbox dropdowns of the Angular dashboard). Nothing
 * ticked means "all": the first row clears the choice. The list stays open while ticking, and opens in a portal.
 */
export function MultiSelect({
  options,
  values,
  onChange,
  allLabel = "All",
  searchPlaceholder = "Search...",
  emptyText = "Nothing found",
  disabled,
  className,
  chips = false,
  "aria-label": ariaLabel,
}: {
  options: ComboboxOption[];
  values: string[];
  onChange: (values: string[]) => void;
  allLabel?: string;
  searchPlaceholder?: string;
  emptyText?: string;
  disabled?: boolean;
  className?: string;
  /**
   * Show what is ticked as small tags with a cross, inside the box (the old admin's multi-select): `allLabel` is then
   * the hint of an empty box, and there is no "all" row.
   */
  chips?: boolean;
  "aria-label"?: string;
}) {
  const field = useFieldControl();
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const shown = useMemo(() => options.filter((o) => matchesQuery(o, query)), [options, query]);

  const toggle = (value: string) =>
    onChange(values.includes(value) ? values.filter((v) => v !== value) : [...values, value]);

  return (
    <Popover.Root
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) setQuery("");
      }}
    >
      {chips ? (
        <Popover.Trigger asChild>
          {/* a box, not a button: the tags inside it have buttons of their own */}
          <div
            role="combobox"
            id={field.id}
            aria-label={ariaLabel}
            aria-haspopup="listbox"
            aria-controls={listId}
            aria-expanded={open}
            aria-disabled={disabled || undefined}
            tabIndex={disabled ? -1 : 0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                if (!disabled) setOpen(true);
              }
            }}
            className={cn(
              "flex min-h-10 w-full cursor-pointer items-center gap-2 rounded-md border border-input bg-surface py-1 pl-2 pr-2 text-left text-foreground focus-visible:outline-2 focus-visible:outline-ring aria-disabled:opacity-50",
              className,
            )}
          >
            <span className="flex min-w-0 flex-1 flex-wrap gap-1.5">
              {values.length === 0 && <span className="px-1 text-muted">{allLabel}</span>}
              {values.map((value) => {
                const label = options.find((o) => o.value === value)?.label ?? value;
                return (
                  <span
                    key={value}
                    className="inline-flex max-w-full items-center gap-1 rounded-sm bg-primary px-1.5 py-0.5 text-xs text-primary-foreground"
                  >
                    <button
                      type="button"
                      aria-label={`Remove ${label}`}
                      disabled={disabled}
                      onClick={(e) => {
                        e.stopPropagation();
                        onChange(values.filter((v) => v !== value));
                      }}
                      className="leading-none hover:opacity-80"
                    >
                      <X className="size-3" aria-hidden />
                    </button>
                    <span className="truncate">{label}</span>
                  </span>
                );
              })}
            </span>
            {values.length > 0 && !disabled && (
              <button
                type="button"
                aria-label="Clear all"
                onClick={(e) => {
                  e.stopPropagation();
                  onChange([]);
                }}
                className="text-muted hover:text-foreground"
              >
                <X className="size-4" aria-hidden />
              </button>
            )}
            <ChevronDown className="size-4 shrink-0 text-muted" aria-hidden />
          </div>
        </Popover.Trigger>
      ) : (
        <Popover.Trigger
          type="button"
          id={field.id}
          aria-label={ariaLabel}
          aria-haspopup="listbox"
          aria-expanded={open}
          disabled={disabled}
          className={cn(
            "flex h-10 w-full items-center justify-between gap-2 rounded-md border border-input bg-surface pl-3 pr-2 text-left text-foreground focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50",
            className,
          )}
        >
          <span className={cn("truncate", values.length === 0 && "text-muted")}>
            {selectionSummary(options, values, allLabel)}
          </span>
          <ChevronDown className="size-4 shrink-0 text-muted" aria-hidden />
        </Popover.Trigger>
      )}
      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={4}
          collisionPadding={8}
          className="z-50 w-(--radix-popover-trigger-width) min-w-60 rounded-lg border border-border bg-surface text-foreground shadow-pop"
        >
          <div className="flex items-center gap-2 border-b border-border px-3">
            <Search className="size-4 shrink-0 text-muted" aria-hidden />
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={searchPlaceholder}
              aria-label={searchPlaceholder}
              className="h-10 w-full bg-transparent outline-none placeholder:text-muted"
            />
          </div>
          <ul
            id={listId}
            role="listbox"
            aria-multiselectable
            className="max-h-60 overflow-y-auto p-1"
          >
            {!chips && (
              <Row checked={values.length === 0} label={allLabel} onClick={() => onChange([])} />
            )}
            {shown.map((option) => (
              <Row
                key={option.value}
                checked={values.includes(option.value)}
                label={option.label}
                hint={option.hint}
                onClick={() => toggle(option.value)}
              />
            ))}
            {shown.length === 0 && (
              <li className="px-3 py-4 text-center text-sm text-muted">{emptyText}</li>
            )}
          </ul>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

function Row({
  checked,
  label,
  hint,
  onClick,
}: {
  checked: boolean;
  label: string;
  hint?: string;
  onClick: () => void;
}) {
  return (
    <li
      role="option"
      aria-selected={checked}
      onClick={onClick}
      className="flex cursor-pointer items-center gap-3 rounded-md px-3 py-2 text-sm hover:bg-surface-muted"
    >
      <span
        aria-hidden
        className={cn(
          "flex size-4 shrink-0 items-center justify-center rounded border",
          checked ? "border-primary bg-primary text-primary-foreground" : "border-input",
        )}
      >
        {checked && <Check className="size-3" />}
      </span>
      <span className="min-w-0">
        <span className="block truncate">{label}</span>
        {hint && <span className="block truncate text-xs text-muted">{hint}</span>}
      </span>
    </li>
  );
}
