"use client";

import { useQuery } from "@tanstack/react-query";
import { Copy, Store } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { usePermission } from "@/core/auth";
import { fetchStoreChoices } from "@/features/stores/api";
import { useConfirm } from "@/shared/confirm/ConfirmProvider";
import { useApiMutation } from "@/shared/hooks/useApiMutation";
import { type Column } from "@/shared/list/DataTable";
import { ServerListTable } from "@/shared/list/ServerListTable";
import { useListParams } from "@/shared/list/useListParams";
import { notify } from "@/shared/notify/notifier";
import { Button } from "@/shared/ui/Button";
import { Combobox } from "@/shared/ui/Combobox";
import { Loader } from "@/shared/ui/Loader";
import { NativeSelect } from "@/shared/ui/NativeSelect";
import { cn } from "@/shared/utils/cn";
import { changeOrderStatus, fetchOrders, ORDER_FILTERS, ORDERS_KEY } from "./api";
import { money, shortDate } from "./format";
import { paymentTypeLabel } from "./payment-type";
import { PickupCodeDialog } from "./PickupCodeDialog";
import { ProductImage } from "./ProductImage";
import { isFinal, nextStatuses, statusLabel, STATUS_FILTERS } from "./status";
import { StatusBadge } from "./StatusBadge";
import type { OrderRow } from "./types";

const DATE_RANGES = [1, 3, 7, 14, 30, 90, 180, 365];
const dateLabel = (days: number) => `Last ${days} day${days > 1 ? "s" : ""}`;

/** The orders, one row for each item bought (Angular `order-list`): filters, status changes and self pickup hand over. */
export function OrdersListPage() {
  const confirm = useConfirm();
  const canEdit = usePermission("Order Management", "EDIT");
  const [handingOver, setHandingOver] = useState<string | null>(null);
  const { params } = useListParams(undefined, ORDER_FILTERS);
  const stores = useQuery({
    queryKey: ["stores", "choices"],
    queryFn: ({ signal }) => fetchStoreChoices(signal),
  });
  const change = useApiMutation({
    run: changeOrderStatus,
    refresh: [[ORDERS_KEY]],
    feedback: "toast",
  });

  async function choose(order: OrderRow, status: string) {
    if (order.is_self_pickup && status === "delivered")
      return setHandingOver(order.custom_order_id);
    if (status === "cancelled") {
      const yes = await confirm({
        title: "Cancel this order item?",
        text: "A cancelled item cannot be changed again.",
        confirmText: "Yes, cancel it",
        tone: "danger",
      });
      if (!yes) return;
    }
    change.mutate({ id: order.id, status });
  }

  const copy = (id: string) =>
    navigator.clipboard.writeText(id).then(
      () => notify.toast.success("Order ID copied"),
      () => notify.toast.error("Unable to copy"),
    );

  const columns: Column<OrderRow>[] = [
    {
      key: "no",
      header: "S.No",
      cell: (_o, i) => (params.page - 1) * params.perPage + i + 1,
      className: "w-12",
    },
    {
      key: "product",
      header: "Product",
      cell: (o) => (
        <div className="flex items-center gap-3">
          <ProductImage src={o.product.image_url} className="size-12" />
          <div className="min-w-0">
            <div className="font-medium">{o.product.name || "—"}</div>
            {o.product.sku && <div className="text-xs text-muted">{o.product.sku}</div>}
            {o.is_self_pickup && (
              <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-warning/20 px-2 py-0.5 text-xs">
                <Store className="size-3" aria-hidden /> Self Pickup
              </span>
            )}
          </div>
        </div>
      ),
    },
    {
      key: "id",
      header: "Order Id",
      cell: (o) => (
        <span className="inline-flex items-center gap-1">
          {o.custom_order_id}
          <button
            type="button"
            aria-label={`Copy order id ${o.custom_order_id}`}
            title="Copy"
            onClick={() => copy(o.custom_order_id)}
            className="text-muted hover:text-primary"
          >
            <Copy className="size-3.5" aria-hidden />
          </button>
        </span>
      ),
    },
    {
      key: "who",
      header: "Store / Customer",
      cell: (o) => (
        <div>
          <div>{o.store_name || "—"}</div>
          <div className="text-xs text-muted">{o.customer_name || "—"}</div>
        </div>
      ),
    },
    {
      key: "qty",
      header: "Qty x Price",
      cell: (o) => `${o.quantity} × ${money(o.price)}`,
    },
    {
      key: "total",
      header: "Line total",
      cell: (o) => <strong>{money(o.line_total)}</strong>,
    },
    {
      key: "payment",
      header: "Payment",
      cell: (o) => <span>{paymentTypeLabel(o.payment_type)}</span>,
    },
    {
      key: "status",
      header: "Status",
      cell: (o) => (
        <div className="flex flex-col items-start gap-1.5">
          <StatusBadge status={o.status} />
          {canEdit && !isFinal(o.status) && (
            <NativeSelect
              aria-label={`Change status of ${o.custom_order_id}`}
              value=""
              onChange={(e) => e.target.value && choose(o, e.target.value)}
              className="h-8 w-36 text-xs"
            >
              <option value="">Change Status</option>
              {nextStatuses(o.status, o.is_self_pickup).map((s) => (
                <option key={s} value={s}>
                  {statusLabel(s)}
                </option>
              ))}
            </NativeSelect>
          )}
        </div>
      ),
    },
    { key: "date", header: "Ordered at", cell: (o) => shortDate(o.ordered_at) },
    {
      key: "action",
      header: "Action",
      cell: (o) => (
        <Button asChild size="sm">
          <Link href={`/order-management/orders/${encodeURIComponent(o.custom_order_id)}`}>
            View Details
          </Link>
        </Button>
      ),
    },
  ];

  return (
    <>
      {change.isPending && <Loader />}
      <h1 className="mb-4 text-lg">Orders</h1>
      <ServerListTable
        queryKey={ORDERS_KEY}
        fetcher={fetchOrders}
        columns={columns}
        getRowId={(o) => o.id}
        emptyText="No orders available"
        dense
        filterKeys={ORDER_FILTERS}
        toolbar={({ values, set, clear }) => (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by status">
              {["", ...STATUS_FILTERS].map((s) => (
                <button
                  key={s || "all"}
                  type="button"
                  aria-pressed={(values.status ?? "") === s}
                  onClick={() => set("status", s)}
                  className={cn(
                    "rounded-full border px-4 py-1 text-sm",
                    (values.status ?? "") === s
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border hover:bg-surface-muted",
                  )}
                >
                  {s ? statusLabel(s) : "All"}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Combobox
                aria-label="Filter by store"
                className="w-56"
                placeholder="Filter by store"
                options={[
                  { value: "", label: "All stores" },
                  ...(stores.data ?? []).map((s) => ({ value: String(s.id), label: s.store_name })),
                ]}
                value={values.store_id ?? ""}
                onChange={(v) => set("store_id", v)}
              />
              <NativeSelect
                aria-label="Filter by date range"
                value={values.days ?? ""}
                onChange={(e) => set("days", e.target.value)}
              >
                <option value="">All dates</option>
                {DATE_RANGES.map((d) => (
                  <option key={d} value={d}>
                    {dateLabel(d)}
                  </option>
                ))}
              </NativeSelect>
              {Object.values(values).some(Boolean) && (
                <Button variant="ghost" onClick={clear}>
                  Clear filters
                </Button>
              )}
            </div>
          </div>
        )}
      />
      <PickupCodeDialog orderId={handingOver} onClose={() => setHandingOver(null)} />
    </>
  );
}
