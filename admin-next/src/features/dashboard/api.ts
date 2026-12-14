import { http } from "@/core/auth";
import type { DashboardSummary, SalesTrend } from "./types";

export const DASHBOARD_KEY = "dashboard";

interface Envelope<T> {
  status: boolean;
  message?: string;
  records: T;
}

async function read<T>(
  path: string,
  params: Record<string, string | undefined>,
  signal?: AbortSignal,
) {
  const res = await http.get<Envelope<T>>(path, { params, signal });
  if (!res.status) throw new Error(res.message ?? "The dashboard could not be loaded.");
  return res.records;
}

export const fetchDashboard = (signal?: AbortSignal) =>
  read<DashboardSummary>("dashboard", {}, signal);

export const fetchSalesTrend = (
  range: { start_date?: string; end_date?: string },
  signal?: AbortSignal,
) =>
  read<SalesTrend>(
    "sales-cancellation-report",
    { start_date: range.start_date || undefined, end_date: range.end_date || undefined },
    signal,
  );
