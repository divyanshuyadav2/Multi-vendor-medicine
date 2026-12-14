"use client";

import * as Popover from "@radix-ui/react-popover";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/shared/utils/cn";

export interface PlaceholderOption {
  label: string;
  value: string;
}

/**
 * The "Placeholder Field" select above the body of a mail (Angular used a Material outlined select): the label sits
 * inside the box, floats up onto the border once the list is open or a field was chosen, and the list opens under it.
 * Choosing a field hands its text to `onPick`; the choice stays shown, and choosing it again inserts it again.
 */
export function PlaceholderSelect({
  options,
  onPick,
  label = "Placeholder Field",
}: {
  options: PlaceholderOption[];
  onPick: (value: string) => void;
  label?: string;
}) {
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [chosen, setChosen] = useState<PlaceholderOption | null>(null);
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLUListElement>(null);
  const floated = open || chosen !== null;

  useEffect(() => {
    listRef.current?.children[active]?.scrollIntoView?.({ block: "nearest" });
  }, [active, open]);

  function openChange(next: boolean) {
    setOpen(next);
    if (next)
      setActive(
        Math.max(
          0,
          options.findIndex((o) => o.value === chosen?.value),
        ),
      );
  }

  function choose(option: PlaceholderOption | undefined) {
    if (!option) return;
    setChosen(option);
    setOpen(false);
    onPick(option.value);
  }

  function onKeyDown(event: React.KeyboardEvent) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((i) => Math.min(i + 1, options.length - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (event.key === "Enter") {
      event.preventDefault();
      choose(options[active]);
    }
  }

  return (
    <Popover.Root open={open} onOpenChange={openChange}>
      <div className="relative mb-4 mt-2 w-full">
        <Popover.Trigger
          type="button"
          role="combobox"
          aria-label={label}
          aria-expanded={open}
          aria-controls={open ? listId : undefined}
          className={cn(
            "flex h-12 w-full items-center justify-between rounded-md border bg-surface pl-3 pr-3 text-left text-foreground outline-none",
            open
              ? "border-primary ring-1 ring-primary"
              : "border-input focus-visible:border-primary",
          )}
        >
          <span className="truncate">{chosen?.label ?? ""}</span>
          <svg
            viewBox="0 0 10 5"
            className={cn("ml-2 h-[5px] w-2.5 shrink-0", open ? "fill-primary" : "fill-muted")}
            aria-hidden
          >
            <path d="M0 0h10L5 5z" />
          </svg>
        </Popover.Trigger>
        <span
          aria-hidden
          className={cn(
            "pointer-events-none absolute left-2.5 bg-surface px-1 transition-all",
            floated ? "-top-2 text-xs" : "top-1/2 -translate-y-1/2 text-base",
            open ? "text-primary" : "text-muted",
          )}
        >
          {label}
        </span>
      </div>
      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={-6}
          collisionPadding={8}
          onKeyDown={onKeyDown}
          className="z-50 w-(--radix-popover-trigger-width) rounded-md bg-surface py-2 text-foreground shadow-pop"
        >
          <ul
            ref={listRef}
            id={listId}
            role="listbox"
            aria-label={label}
            className="max-h-72 overflow-y-auto"
          >
            {options.map((option, index) => (
              <li
                key={option.value}
                role="option"
                aria-selected={option.value === chosen?.value}
                onMouseEnter={() => setActive(index)}
                onClick={() => choose(option)}
                className={cn(
                  "cursor-pointer px-4 py-3.5",
                  index === active && "bg-surface-muted",
                  option.value === chosen?.value && "text-primary",
                )}
              >
                {option.label}
              </li>
            ))}
            {options.length === 0 && <li className="px-4 py-3.5 text-muted">No fields</li>}
          </ul>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
