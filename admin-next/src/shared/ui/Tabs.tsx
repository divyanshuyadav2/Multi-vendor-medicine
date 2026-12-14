"use client";

import { cn } from "@/shared/utils/cn";

export interface TabItem<T extends string | number> {
  id: T;
  label: string;
}

/**
 * The pill tabs of the old admin (Angular `ngbNav` with `nav-pills`): the active tab is filled, the others are
 * plain. `justified` makes the tabs share the full width. The page shows the content of the active tab itself.
 */
export function Tabs<T extends string | number>({
  tabs,
  value,
  onChange,
  justified = false,
  label,
  className,
}: {
  tabs: readonly TabItem<T>[];
  value: T;
  onChange: (id: T) => void;
  justified?: boolean;
  /** The accessible name of the group of tabs. */
  label?: string;
  className?: string;
}) {
  return (
    <div role="tablist" aria-label={label} className={cn("flex flex-wrap gap-2", className)}>
      {tabs.map((tab) => (
        <button
          key={tab.id}
          role="tab"
          type="button"
          aria-selected={value === tab.id}
          onClick={() => onChange(tab.id)}
          className={cn(
            "rounded-md px-4 py-2 text-center",
            justified && "flex-1",
            value === tab.id ? "bg-[#153450] text-white" : "hover:bg-surface-muted",
          )}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}
