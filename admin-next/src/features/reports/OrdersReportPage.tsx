"use client";

import { Download } from "lucide-react";
import { useState } from "react";
import { money } from "@/features/orders/format";
import { paymentTypeLabel } from "@/features/orders/payment-type";
import { type Column } from "@/shared/list/DataTable";
import { ServerListTable } from "@/shared/list/ServerListTable";
import { notify } from "@/shared/notify/notifier";
import { Button } from "@/shared/ui/Button";
import { downloadText } from "@/shared/utils/download";
import { fetchOrdersCsv, fetchOrdersReport, ORDERS_REPORT_KEY, REPORT_FILTERS } from "./api";
import { DateRangeFilter } from "./DateRangeFilter";
import { SummaryTiles } from "./SummaryTiles";
import type { OrdersReportRow, ReportSummary } from "./types";

const columns: Column<OrdersReportRow>[] = [
  { key: "id", header: "Order Id", cell: (r) => r.custom_order_id },
  { key: "date", header: "Ordered at", cell: (r) => r.ordered_at ?? "—" },
  { key: "customer", header: "Customer", cell: (r) => r.customer_name || "—" },
  {
    key: "payment",
    header: "Payment",
    cell: (r) => <span>{paymentTypeLabel(r.payment_type)}</span>,
  },
  {
    key: "pickup",
    header: "Fulfillment",
    cell: (r) => (r.is_self_pickup ? "Self Pickup" : "Delivery"),
  },
  { key: "items", header: "Items", cell: (r) => r.items },
  { key: "units", header: "Units", cell: (r) => r.units },
  { key: "amount", header: "Amount", cell: (r) => <strong>{money(r.amount)}</strong> },
  {
    key: "cancelled",
    header: "Cancelled items",
    cell: (r) => (r.cancelled_items ? <span className="text-danger">{r.cancelled_items}</span> : 0),
  },
];

/** One row for each order in a date range, the totals of the range, and the whole range as a CSV (the old page was empty). */
export function OrdersReportPage() {
  const [exporting, setExporting] = useState(false);

  async function exportCsv(range: Record<string, string>) {
    setExporting(true);
    try {
      const csv = await fetchOrdersCsv(range);
      const from = range.from_date || "this-month";
      downloadText(`orders-report-${from}${range.to_date ? `-to-${range.to_date}` : ""}.csv`, csv);
    } catch (error) {
      notify.toast.error(error);
    } finally {
      setExporting(false);
    }
  }

  return (
    <>
      <h1 className="mb-4 text-lg">Orders Report</h1>
      <ServerListTable
        queryKey={ORDERS_REPORT_KEY}
        fetcher={fetchOrdersReport}
        columns={columns}
        getRowId={(r) => r.order_id}
        emptyText="No orders in this period"
        dense
        filterKeys={REPORT_FILTERS}
        toolbar={({ values, setMany, meta }) => (
          <div className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <DateRangeFilter value={values} onChange={(range) => setMany({ ...range })} />
              <Button variant="outline" disabled={exporting} onClick={() => exportCsv(values)}>
                <Download className="size-4" aria-hidden /> Export CSV
              </Button>
            </div>
            <SummaryTiles summary={meta?.summary as ReportSummary | undefined} />
          </div>
        )}
      />
    </>
  );
}
