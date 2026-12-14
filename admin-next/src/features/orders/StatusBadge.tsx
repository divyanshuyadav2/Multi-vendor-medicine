import { cn } from "@/shared/utils/cn";
import { statusLabel, STATUS_TONE } from "./status";

export function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={cn(
        "inline-block rounded-full px-2.5 py-0.5 text-xs font-medium",
        STATUS_TONE[status] ?? "bg-surface-muted text-muted",
      )}
    >
      {statusLabel(status)}
    </span>
  );
}
