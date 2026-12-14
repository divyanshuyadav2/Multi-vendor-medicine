import { Ban, Banknote, Boxes, ShoppingCart, type LucideIcon } from "lucide-react";
import { money } from "@/features/orders/format";
import { StatCard } from "@/shared/ui/StatCard";
import type { ReportSummary } from "./types";

/** The totals of a report range. A cancelled item is counted apart and is not in the amount. */
export function SummaryTiles({ summary }: { summary: ReportSummary | undefined }) {
  const tiles: [string, string, LucideIcon][] = [
    ["Orders", String(summary?.orders ?? 0), ShoppingCart],
    ["Units sold", String(summary?.units ?? 0), Boxes],
    ["Sales amount", money(summary?.amount ?? 0), Banknote],
    ["Cancelled items", String(summary?.cancelled_items ?? 0), Ban],
  ];
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {tiles.map(([title, value, icon]) => (
        <StatCard key={title} title={title} value={value} icon={icon} />
      ))}
    </div>
  );
}
