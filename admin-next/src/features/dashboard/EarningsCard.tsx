import { CreditCard } from "lucide-react";
import { money } from "@/features/orders/format";
import { Card, CardBody } from "@/shared/ui/Card";
import type { DashboardSummary } from "./types";

/** Money received this month and last month, and the subscriptions (the "Current Month's Earnings" card; the client asked for these two headings). */
export function EarningsCard({ summary }: { summary: DashboardSummary | undefined }) {
  const rows = [
    ["Current Month's Earnings", summary && money(summary.current_month_payment)],
    ["Last Month's Earnings", summary && money(summary.last_month_payment)],
  ] as const;
  return (
    <Card>
      <CardBody className="text-center">
        <span className="mx-auto mb-3 flex size-20 items-center justify-center rounded-full bg-surface-muted">
          <CreditCard className="size-10" aria-hidden />
        </span>
        {rows.map(([label, value]) => (
          <div key={label} className="mb-3">
            <h3 className="text-lg font-semibold text-heading">{label}</h3>
            <p className="text-muted">Amount Received</p>
            <p className="text-xl font-semibold text-highlight">{value ?? "—"}</p>
          </div>
        ))}
        <p className="text-muted">{summary?.total_subscriptions ?? "—"} Total Subscriptions</p>
        <p className="text-muted">{summary?.active_subscriptions ?? "—"} Active Subscriptions</p>
      </CardBody>
    </Card>
  );
}
