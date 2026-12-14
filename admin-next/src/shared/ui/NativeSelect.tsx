"use client";

import { ChevronDown } from "lucide-react";
import { useFieldControl } from "@/shared/forms/Field";
import { cn } from "@/shared/utils/cn";

/**
 * The app's standard select. A native <select> is accessible, works well on phones and costs nothing,
 * so it is wrapped for consistent styling instead of building a custom listbox.
 */
export function NativeSelect({
  className,
  wrapperClassName,
  children,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement> & { wrapperClassName?: string }) {
  const field = useFieldControl();
  return (
    <div className={cn("relative inline-block", wrapperClassName)}>
      <select
        className={cn(
          "h-10 w-full appearance-none rounded-md border border-input bg-surface pl-3 pr-9 text-foreground focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50 aria-[invalid=true]:border-danger",
          className,
        )}
        {...field}
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted"
        aria-hidden
      />
    </div>
  );
}
