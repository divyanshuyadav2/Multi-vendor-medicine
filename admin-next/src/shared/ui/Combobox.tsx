"use client";

import * as Popover from "@radix-ui/react-popover";
import { Check, ChevronDown, Search, X } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { cn } from "@/shared/utils/cn";

export interface ComboboxOption {
  value: string;
  label: string;
  /** A second, muted line that tells equal labels apart (e.g. who created a role). Also searched. */
  hint?: string;
}

/** Whether an option matches what was typed: every word must appear in the label or the hint. */
export function matchesQuery(option: ComboboxOption, query: string): boolean {
  const text = `${option.label} ${option.hint ?? ""}`.toLowerCase();
  return query
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => text.includes(word));
}

/**
 * A select you can search: click, type to narrow a long list, arrow keys and Enter to choose, Escape to close.
 * The list opens in a portal, so a table or card with `overflow` never clips it. Use it instead of NativeSelect
 * whenever the list can be long.
 */
export function Combobox({
  options,
  value,
  onChange,
  placeholder = "Select",
  searchPlaceholder = "Search...",
  emptyText = "Nothing found",
  disabled,
  clearable = false,
  className,
  "aria-label": ariaLabel,
}: {
  options: ComboboxOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyText?: string;
  disabled?: boolean;
  /** Show a cross that clears the choice (`onChange` gets an empty value). */
  clearable?: boolean;
  className?: string;
  "aria-label"?: string;
}) {
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLUListElement>(null);

  const shown = useMemo(() => options.filter((o) => matchesQuery(o, query)), [options, query]);
  const selected = options.find((o) => o.value === value);

  useEffect(() => {
    listRef.current?.children[active]?.scrollIntoView?.({ block: "nearest" });
  }, [active, open]);

  function openChange(next: boolean) {
    setOpen(next);
    if (next) {
      setQuery("");
      setActive(
        Math.max(
          0,
          options.findIndex((o) => o.value === value),
        ),
      );
    }
  }

  function choose(option: ComboboxOption | undefined) {
    if (!option) return;
    onChange(option.value);
    setOpen(false);
  }

  function onKeyDown(event: React.KeyboardEvent) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((i) => Math.min(i + 1, shown.length - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (event.key === "Enter") {
      event.preventDefault();
      choose(shown[active]);
    }
  }

  return (
    <div className="relative">
      <Popover.Root open={open} onOpenChange={openChange}>
        <Popover.Trigger
          type="button"
          role="combobox"
          aria-expanded={open}
          aria-controls={open ? listId : undefined}
          aria-label={ariaLabel}
          disabled={disabled}
          className={cn(
            "flex h-10 w-full items-center justify-between gap-2 rounded-md border border-input bg-surface pl-3 pr-2 text-left text-foreground focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50",
            className,
          )}
        >
          <span className={cn("truncate", !selected && "text-muted")}>
            {selected?.label ?? placeholder}
          </span>
          <span className="flex items-center gap-1">
            {clearable && selected && <span className="size-5" aria-hidden />}
            <ChevronDown className="size-4 shrink-0 text-muted" aria-hidden />
          </span>
        </Popover.Trigger>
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
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActive(0);
                }}
                onKeyDown={onKeyDown}
                placeholder={searchPlaceholder}
                aria-label={searchPlaceholder}
                aria-controls={listId}
                className="h-10 w-full bg-transparent outline-none placeholder:text-muted"
              />
            </div>
            <ul ref={listRef} id={listId} role="listbox" className="max-h-60 overflow-y-auto p-1">
              {shown.map((option, index) => (
                <li
                  key={option.value}
                  role="option"
                  aria-selected={option.value === value}
                  onMouseEnter={() => setActive(index)}
                  onClick={() => choose(option)}
                  className={cn(
                    "flex cursor-pointer items-center justify-between gap-2 rounded-md px-3 py-2 text-sm",
                    index === active && "bg-surface-muted",
                  )}
                >
                  <span className="min-w-0">
                    <span className="block truncate">{option.label}</span>
                    {option.hint && (
                      <span className="block truncate text-xs text-muted">{option.hint}</span>
                    )}
                  </span>
                  {option.value === value && (
                    <Check className="size-4 shrink-0 text-primary" aria-hidden />
                  )}
                </li>
              ))}
              {shown.length === 0 && (
                <li className="px-3 py-4 text-center text-sm text-muted">{emptyText}</li>
              )}
            </ul>
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
      {clearable && selected && !disabled && (
        <button
          type="button"
          aria-label="Clear selection"
          onClick={() => onChange("")}
          className="absolute right-8 top-1/2 grid size-5 -translate-y-1/2 place-items-center rounded text-muted hover:text-foreground"
        >
          <X className="size-4" aria-hidden />
        </button>
      )}
    </div>
  );
}
