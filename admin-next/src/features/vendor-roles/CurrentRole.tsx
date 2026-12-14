import { MinusCircle, ShieldCheck } from "lucide-react";
import { cn } from "@/shared/utils/cn";

/** The role a vendor holds: a round icon and a pill, blue for a role and grey for "No Role" (as the old admin). */
export function CurrentRole({ name }: { name: string | null }) {
  const has = Boolean(name);
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
      <span
        className={cn(
          "grid size-6 place-items-center rounded-full",
          has ? "bg-primary/15 text-primary" : "bg-muted/20 text-muted",
        )}
        aria-hidden
      >
        {has ? <ShieldCheck className="size-3.5" /> : <MinusCircle className="size-3.5" />}
      </span>
      <span
        className={cn(
          "rounded px-2 py-1 text-xs font-medium",
          has ? "bg-primary/10 text-primary" : "bg-muted/15 text-muted",
        )}
      >
        {name ?? "No Role"}
      </span>
    </span>
  );
}
