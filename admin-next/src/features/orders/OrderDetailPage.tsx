"use client";

import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Copy } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { PageTitle } from "@/shared/layout/PageTitle";
import { notify } from "@/shared/notify/notifier";
import { Button } from "@/shared/ui/Button";
import { Card, CardBody } from "@/shared/ui/Card";
import { Loader } from "@/shared/ui/Loader";
import { Tabs } from "@/shared/ui/Tabs";
import { cn } from "@/shared/utils/cn";
import { fetchOrderDetail, ORDERS_KEY } from "./api";
import { money, shortDate } from "./format";
import { ProductImage } from "./ProductImage";
import { statusLabel, stepDone, timeline } from "./status";
import { StatusBadge } from "./StatusBadge";
import type { OrderDetail } from "./types";

const TABS = [
  { id: "order", label: "Order Details" },
  { id: "customer", label: "Customer Details" },
] as const;
type Tab = (typeof TABS)[number]["id"];

/** One value on a details card: a bold label and its text. */
function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1 py-2 sm:grid-cols-[14rem_1fr]">
      <dt className="font-semibold text-heading">{label}</dt>
      <dd>{children || "—"}</dd>
    </div>
  );
}

/** The whole order's status: the items' when they agree, else the least advanced one that is still open. */
function overallStatus(items: OrderDetail["items"]): string {
  const all = new Set(items.map((i) => i.status));
  if (all.size === 1) return items[0].status;
  const open = items.map((i) => i.status).filter((s) => s !== "cancelled");
  return open.find((s) => s !== "delivered") ?? "delivered";
}

/** An order read in full (Angular `single-order-details`): its items, the money, the progress and the customer. */
export function OrderDetailPage({ customOrderId }: { customOrderId: string }) {
  const [tab, setTab] = useState<Tab>("order");
  const detail = useQuery({
    queryKey: [ORDERS_KEY, "detail", customOrderId],
    queryFn: ({ signal }) => fetchOrderDetail(customOrderId, signal),
  });

  if (detail.isPending) return <Loader />;
  if (detail.isError)
    return (
      <div className="space-y-3">
        <p role="alert" className="text-danger">
          {detail.error.message}
        </p>
        <Link href="/order-management/orders" className="text-primary">
          Back to orders
        </Link>
      </div>
    );

  const { order, items, customer } = detail.data;
  const status = overallStatus(items);
  const pickup = order.is_self_pickup;
  const count = items.reduce((sum, i) => sum + i.quantity, 0);
  const shipping = Number(order.delivery_fee ?? 0);
  const total =
    order.total_amount !== null
      ? Number(order.total_amount)
      : Number(order.amount ?? 0) -
        Number(order.discount_price ?? 0) +
        Number(order.estimated_tax ?? 0) +
        shipping;
  const currency = order.currency;
  const pick = customer.self_pickup;
  const address = customer.address;

  return (
    <>
      <PageTitle
        title="Order details"
        breadcrumbs={[{ label: "Order Management" }, { label: "Order details", active: true }]}
      />
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Button asChild size="sm" variant="outline">
          <Link href="/order-management/orders">
            <ArrowLeft className="size-4" aria-hidden /> Back to orders
          </Link>
        </Button>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-base font-semibold text-heading">{order.custom_order_id}</span>
          <button
            type="button"
            aria-label="Copy order id"
            title="Copy"
            onClick={() =>
              navigator.clipboard.writeText(order.custom_order_id).then(
                () => notify.toast.success("Order ID copied"),
                () => notify.toast.error("Unable to copy"),
              )
            }
            className="text-muted hover:text-primary"
          >
            <Copy className="size-4" aria-hidden />
          </button>
          <StatusBadge status={status} />
          <span className="rounded bg-surface-muted px-2 py-0.5 text-xs font-medium">
            {pickup ? "Self pickup" : "Home delivery"}
          </span>
        </div>
      </div>

      <Tabs tabs={TABS} value={tab} onChange={setTab} label="Order sections" className="mb-4" />

      {tab === "order" ? (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {(
              [
                ["Items", String(count)],
                ["Subtotal", money(order.amount, currency)],
                ["Discount", money(order.discount_price, currency)],
                ["Tax", money(order.estimated_tax, currency)],
              ] as const
            ).map(([label, value]) => (
              <Card key={label}>
                <CardBody>
                  <div className="text-sm text-muted">{label}</div>
                  <div className="text-xl font-semibold text-heading">{value}</div>
                </CardBody>
              </Card>
            ))}
            <div className="rounded-lg bg-primary p-5 text-primary-foreground shadow-card">
              <div className="text-sm opacity-90">Grand total</div>
              <div className="text-xl font-semibold">{money(total, currency)}</div>
            </div>
          </div>

          {status !== "cancelled" && (
            <ol
              className="flex flex-wrap items-center gap-x-8 gap-y-2 px-1 text-sm"
              aria-label="Order progress"
            >
              {timeline(pickup).map((step) => {
                const done = stepDone(status, step, pickup);
                return (
                  <li key={step} className="flex items-center gap-2">
                    <span
                      aria-hidden
                      className={cn("size-2.5 rounded-full", done ? "bg-success" : "bg-input")}
                    />
                    <span className={done ? "font-medium text-heading" : "text-muted"}>
                      {statusLabel(step)}
                    </span>
                    <span className="sr-only">{done ? "(reached)" : "(not reached)"}</span>
                  </li>
                );
              })}
            </ol>
          )}

          <Card>
            <CardBody>
              <dl>
                <Row label="Order Id">{order.custom_order_id}</Row>
                <Row label="Order Date & Time">{shortDate(order.ordered_at)}</Row>
                <Row label="Payment Method">
                  <span className="capitalize">{order.payment_type}</span>
                  {order.payment_status && (
                    <span className="ml-2 text-muted">({order.payment_status})</span>
                  )}
                </Row>
                <Row label="Store">{order.store_name}</Row>
                <Row label="Fulfillment">{pickup ? "Self pickup" : "Home delivery"}</Row>
                {shipping > 0 && <Row label="Shipping">{money(shipping, currency)}</Row>}
              </dl>
            </CardBody>
          </Card>

          <h2 className="text-base font-medium">Items in this Order</h2>
          <div className="space-y-3">
            {items.map((item) => (
              <Card key={item.id}>
                <CardBody className="flex flex-wrap gap-4">
                  <ProductImage src={item.image_url} className="size-24" />
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium">
                        {item.product_name || "Product no longer available"}
                      </span>
                      <StatusBadge status={item.status} />
                    </div>
                    <div>
                      <span className="text-muted">Qty:</span> {item.quantity}{" "}
                      <span className="ml-3 text-muted">Price:</span>{" "}
                      {money(item.price, item.currency)}{" "}
                      <span className="ml-3 text-muted">Line total:</span>{" "}
                      <strong>{money(item.line_total, item.currency)}</strong>
                    </div>
                    {item.sku && (
                      <div>
                        <span className="text-muted">SKU:</span> {item.sku}
                      </div>
                    )}
                    {item.attributes.map((a) => (
                      <div key={a.attribute_name}>
                        <span className="text-muted">{a.attribute_name}:</span> {a.attribute_value}
                      </div>
                    ))}
                    {Object.entries(item.dates)
                      .filter(([, when]) => when)
                      .map(([step, when]) => (
                        <div key={step} className="text-xs text-muted">
                          {statusLabel(step.replace("_", " "))}: {shortDate(when)}
                        </div>
                      ))}
                  </div>
                </CardBody>
              </Card>
            ))}
          </div>
        </div>
      ) : (
        <Card>
          <CardBody>
            {pickup ? (
              <dl>
                <Row label="Receiver name">{pick?.receiver}</Row>
                <Row label="Email">{pick?.receiver_email}</Row>
                <Row label="Phone number">
                  {pick?.phone_number
                    ? `${pick.calling_code ?? ""} ${pick.phone_number}`.trim()
                    : ""}
                </Row>
                <Row label="Identification number">{pick?.identification_no}</Row>
                <Row label="Pickup date">{pick?.pickup_date}</Row>
                <Row label="Pickup time">
                  {pick?.pickup_from ? `${pick.pickup_from} - ${pick.pickup_to ?? ""}` : ""}
                </Row>
              </dl>
            ) : (
              <dl>
                <Row label="Customer name">
                  {address?.full_name || `${customer.first_name} ${customer.last_name}`.trim()}
                </Row>
                <Row label="Email">{customer.email}</Row>
                <Row label="Delivery address">
                  {address && (
                    <>
                      {[address.address_1, address.address, address.landmark]
                        .filter(Boolean)
                        .join(", ")}
                      <br />
                      {[address.neighborhood, address.township, address.city, address.state_name]
                        .filter(Boolean)
                        .join(", ")}{" "}
                      {address.zip_code}
                      <br />
                      {address.country_name}
                    </>
                  )}
                </Row>
                <Row label="Phone number">
                  {address?.mobile
                    ? `${address.calling_code ?? ""} ${address.mobile}`.trim()
                    : `${customer.calling_code ?? ""} ${customer.mobile ?? ""}`.trim()}
                </Row>
              </dl>
            )}
          </CardBody>
        </Card>
      )}
    </>
  );
}
