import { LoaderCircle } from "lucide-react";
import { cn } from "@/shared/utils/cn";

export function Spinner({ className }: { className?: string }) {
  return <LoaderCircle className={cn("size-5 animate-spin", className)} aria-hidden />;
}

/** Full-screen loading overlay. Replaces `<app-loader *ngIf="loading">` (57 templates). Render it only while loading. */
export function Loader({ label = "Loading" }: { label?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-background/70"
    >
      <Spinner className="size-12 text-primary" />
      <span className="sr-only">{label}</span>
    </div>
  );
}
