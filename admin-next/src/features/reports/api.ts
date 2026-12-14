import { http } from "@/core/auth";
import { legacyListFetcher } from "@/shared/list/legacyList";
import type { OrdersReportRow, ReportSummary, SalesReport } from "./types";

export const ORDERS_REPORT_KEY = "orders-report";
export const SALES_REPORT_KEY = "sales-report";

/** The date range of a report is kept in the page address. */
export const REPORT_FILTERS = ["from_date", "to_date"] as const;

export const fetchOrdersReport = legacyListFetcher<OrdersReportRow>("admin/orders-report", {
  metaKeys: ["summary"],
});

export type { ReportSummary };

interface Envelope {
  status: boolean;
  message?: string;
}

export async function fetchSalesReport(
  range: { from_date?: string; to_date?: string },
  signal?: AbortSignal,
) {
  const res = await http.get<SalesReport & Envelope>("admin/sales-report", {
    params: { from_date: range.from_date || undefined, to_date: range.to_date || undefined },
    signal,
  });
  if (!res.status) throw new Error(res.message ?? "The report could not be made.");
  return res;
}

/** Every row of the range as a CSV file (the server writes it, so a long range is not limited to a page). */
export async function fetchOrdersCsv(range: { from_date?: string; to_date?: string }) {
  const res = await http.get<string | Envelope>("admin/orders-report/export", {
    params: { from_date: range.from_date || undefined, to_date: range.to_date || undefined },
  });
  if (typeof res !== "string") throw new Error(res.message ?? "The report could not be exported.");
  return res;
}
