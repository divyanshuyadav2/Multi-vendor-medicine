"use client";

import { useT } from "@/core/i18n";
import { useFieldControl } from "@/shared/forms/Field";
import { cn } from "@/shared/utils/cn";

export function Textarea({
  className,
  rows = 4,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const field = useFieldControl();
  const t = useT();
  return (
    <textarea
      rows={rows}
      className={cn(
        "w-full rounded-md border border-input bg-surface px-3 py-2 text-foreground placeholder:text-muted focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ring disabled:opacity-50 aria-[invalid=true]:border-danger",
        className,
      )}
      {...field}
      {...props}
      placeholder={props.placeholder ? t(props.placeholder) : undefined}
    />
  );
}
