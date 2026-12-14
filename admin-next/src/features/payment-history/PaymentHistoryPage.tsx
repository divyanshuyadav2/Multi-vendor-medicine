"use client";

import { ExternalLink, FileText, Receipt } from "lucide-react";
import { money } from "@/features/orders/format";
import { type Column } from "@/shared/list/DataTable";
import { ServerListTable } from "@/shared/list/ServerListTable";
import { useListParams } from "@/shared/list/useListParams";
import { cn } from "@/shared/utils/cn";
import {
  fetchPaymentHistory,
  HISTORY_FILTERS,
  PAYMENT_HISTORY_KEY,
  type PaymentRecord,
} from "./api";

const TONE: Record<string, string> = {
  paid: "bg-success/15 text-success",
  succeeded: "bg-success/15 text-success",
  active: "bg-success/15 text-success",
  failed: "bg-danger/15 text-danger",
  uncollectible: "bg-danger/15 text-danger",
  pending: "bg-warning/20 text-heading",
  open: "bg-warning/20 text-heading",
};

const title = (text: string | null) => (text ? text.charAt(0).toUpperCase() + text.slice(1) : "—");
const day = (stamp: string | null) => (stamp ? stamp.slice(0, 10) : "—");

/** The invoices of a membership: when, which plan, how much, paid or not, and the invoice to open or save as PDF. */
export function PaymentHistoryPage() {
  const { params } = useListParams(undefined, HISTORY_FILTERS);
  const columns: Column<PaymentRecord>[] = [
    {
      key: "no",
      header: "#",
      cell: (_r, i) => (params.page - 1) * params.perPage + i + 1,
      className: "w-12",
    },
    { key: "date", header: "Date", cell: (r) => day(r.paid_at ?? r.created_at) },
    { key: "plan", header: "Plan", cell: (r) => r.plan_nickname || "—" },
    { key: "interval", header: "Interval", cell: (r) => title(r.plan_interval) },
    { key: "type", header: "Type", cell: () => "Subscription" },
    {
      key: "amount",
      header: "Amount",
      cell: (r) => (
        <strong>
          {money(r.amount, r.currency)} {(r.currency ?? "").toUpperCase()}
        </strong>
      ),
    },
    {
      key: "status",
      header: "Status",
      cell: (r) => (
        <span
          className={cn(
            "inline-block rounded-full px-2.5 py-0.5 text-xs font-medium",
            TONE[r.status ?? ""] ?? "bg-surface-muted text-muted",
          )}
        >
          {title(r.status)}
        </span>
      ),
    },
    {
      key: "invoice",
      header: "Invoice",
      cell: (r) => (
        <span className="inline-flex items-center gap-3">
          {r.invoice_url && (
            <a
              href={r.invoice_url}
              target="_blank"
              rel="noopener noreferrer"
              title="View Invoice"
              aria-label="View invoice"
              className="text-primary"
            >
              <ExternalLink className="size-4" aria-hidden />
            </a>
          )}
          {r.invoice_pdf && (
            <a
              href={r.invoice_pdf}
              target="_blank"
              rel="noopener noreferrer"
              title="Download PDF"
              aria-label="Download invoice PDF"
              className="text-danger"
            >
              <FileText className="size-4" aria-hidden />
            </a>
          )}
          {!r.invoice_url && !r.invoice_pdf && "—"}
        </span>
      ),
    },
  ];

  return (
    <>
      <h1 className="mb-4 text-lg">Payment History</h1>
      <ServerListTable
        queryKey={PAYMENT_HISTORY_KEY}
        fetcher={fetchPaymentHistory}
        columns={columns}
        getRowId={(r) => r.invoice_id ?? r.subscription_id ?? r.created_at ?? ""}
        emptyText="No payment history found."
        searchable={false}
        filterKeys={HISTORY_FILTERS}
      />
      <p className="mt-3 flex items-center gap-2 text-sm text-muted">
        <Receipt className="size-4" aria-hidden /> Invoices come from Stripe, newest first.
      </p>
    </>
  );
}
