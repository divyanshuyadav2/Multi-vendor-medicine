import { cn } from "@/shared/utils/cn";

const TONES = {
  draft: { dot: "bg-warning", label: "Draft" },
  active: { dot: "bg-success", label: "Active" },
  disabled: { dot: "bg-danger", label: "Disabled" },
} as const;

export type Status = keyof typeof TONES;

/**
 * A small coloured dot that says what state a row is in: yellow for a draft, green for active, red for disabled.
 * The state is also given as a tooltip and to screen readers, so colour is not the only signal.
 */
export function StatusDot({ status, className }: { status: Status; className?: string }) {
  const { dot, label } = TONES[status];
  return (
    <span
      role="img"
      aria-label={label}
      title={label}
      className={cn("inline-block size-2.5 shrink-0 rounded-full", dot, className)}
    />
  );
}
