"use client";

import { useQuery } from "@tanstack/react-query";
import { money } from "@/features/orders/format";
import { DataTable, type Column } from "@/shared/list/DataTable";
import { useListParams } from "@/shared/list/useListParams";
import { Card, CardBody } from "@/shared/ui/Card";
import { Loader } from "@/shared/ui/Loader";
import { fetchSalesReport, REPORT_FILTERS, SALES_REPORT_KEY } from "./api";
import { DateRangeFilter } from "./DateRangeFilter";
import { SummaryTiles } from "./SummaryTiles";
import type { SalesReport } from "./types";

const dailyColumns: Column<SalesReport["daily"][number]>[] = [
  { key: "date", header: "Date", cell: (d) => d.date },
  { key: "orders", header: "Orders", cell: (d) => d.orders },
  { key: "units", header: "Units", cell: (d) => d.units },
  { key: "amount", header: "Sales", cell: (d) => <strong>{money(d.amount)}</strong> },
];

const productColumns: Column<SalesReport["top_products"][number]>[] = [
  { key: "no", header: "#", cell: (_p, i) => i + 1, className: "w-10" },
  { key: "name", header: "Product", cell: (p) => p.name || "—" },
  { key: "units", header: "Units", cell: (p) => p.units },
  { key: "amount", header: "Sales", cell: (p) => <strong>{money(p.amount)}</strong> },
];

/** What was sold in a date range: totals, sales for each day and the best selling products. */
export function SalesReportPage() {
  const { params, setFilters } = useListParams(undefined, REPORT_FILTERS);
  const range = params.filters ?? {};
  const report = useQuery({
    queryKey: [SALES_REPORT_KEY, range],
    queryFn: ({ signal }) => fetchSalesReport(range, signal),
  });
  const peak = Math.max(1, ...(report.data?.daily ?? []).map((d) => Number(d.amount)));

  return (
    <>
      {report.isPending && <Loader />}
      <h1 className="mb-4 text-lg">Sales Report</h1>
      <div className="space-y-4">
        <Card>
          <CardBody className="space-y-4">
            <DateRangeFilter value={range} onChange={(r) => setFilters({ ...r })} />
            <SummaryTiles summary={report.data?.summary} />
          </CardBody>
        </Card>
        {report.isError && (
          <p role="alert" className="text-danger">
            {report.error.message}
          </p>
        )}
        {report.data && (
          <>
            <Card>
              <CardBody className="space-y-4">
                <h2 className="text-base font-semibold">Sales by day</h2>
                {report.data.daily.length > 0 && (
                  <ul className="space-y-1" aria-label="Sales by day">
                    {report.data.daily.map((d) => (
                      <li key={d.date} className="flex items-center gap-3 text-sm">
                        <span className="w-24 shrink-0 text-muted">{d.date}</span>
                        <span
                          className="h-4 rounded bg-primary"
                          style={{ width: `${Math.max(2, (Number(d.amount) / peak) * 100)}%` }}
                          aria-hidden
                        />
                        <span>{money(d.amount)}</span>
                      </li>
                    ))}
                  </ul>
                )}
                <DataTable
                  columns={dailyColumns}
                  rows={report.data.daily}
                  getRowId={(d) => d.date}
                  emptyText="No sales in this period"
                />
              </CardBody>
            </Card>
            <Card>
              <CardBody className="space-y-4">
                <h2 className="text-base font-semibold">Best selling products</h2>
                <DataTable
                  columns={productColumns}
                  rows={report.data.top_products}
                  getRowId={(p) => p.product_id}
                  emptyText="No sales in this period"
                />
              </CardBody>
            </Card>
          </>
        )}
      </div>
    </>
  );
}
