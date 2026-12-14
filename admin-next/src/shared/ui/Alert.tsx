import { CircleAlert, CircleCheck, Info } from "lucide-react";
import { cn } from "@/shared/utils/cn";

const TONES = {
  success: { Icon: CircleCheck, classes: "bg-success/10 text-success" },
  error: { Icon: CircleAlert, classes: "bg-danger/10 text-danger" },
  info: { Icon: Info, classes: "bg-info/10 text-info" },
} as const;

/** Inline message. Replaces the `messageType` (1 success, 2 error) + `message` pairs on the auth screens and dialogs. */
export function Alert({
  tone,
  children,
  className,
}: {
  tone: keyof typeof TONES;
  children: React.ReactNode;
  className?: string;
}) {
  const { Icon, classes } = TONES[tone];
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn("flex items-start gap-2 rounded-md px-3 py-2 text-sm", classes, className)}
    >
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />
      <div>{children}</div>
    </div>
  );
}
