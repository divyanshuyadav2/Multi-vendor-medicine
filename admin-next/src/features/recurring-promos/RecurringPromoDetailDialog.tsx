"use client";

import { Pencil } from "lucide-react";
import Link from "next/link";
import { Can } from "@/core/auth";
import { shortDate } from "@/features/promocode/display";
import { Button } from "@/shared/ui/Button";
import { Modal } from "@/shared/ui/Modal";
import { StatusDot } from "@/shared/ui/StatusDot";
import { discountText, kindText } from "./recurringForm";
import type { RecurringPromo } from "./types";

/** Read-only details of one recurring promo (Angular `recurring-purchase-popup`). */
export function RecurringPromoDetailDialog({
  promo,
  onClose,
}: {
  promo: RecurringPromo | null;
  onClose: () => void;
}) {
  return (
    <Modal
      open={promo !== null}
      onOpenChange={(open) => !open && onClose()}
      title="Recurring Purchase Details"
      size="lg"
      footer={
        promo && (
          <>
            <Button variant="secondary" onClick={onClose}>
              Close
            </Button>
            <Can module="Promo Code" action="EDIT">
              <Button asChild variant="primary">
                <Link href={`/recurring-purchases/edit-recurring-purchase/${promo.id}`}>
                  <Pencil className="size-4" aria-hidden /> Edit
                </Link>
              </Button>
            </Can>
          </>
        )
      }
    >
      {promo && <Details promo={promo} />}
    </Modal>
  );
}

function Details({ promo }: { promo: RecurringPromo }) {
  const vendor = promo.vendor;
  const rows: [string, React.ReactNode][] = [
    ["Name", promo.name],
    ["Start Date", shortDate(promo.start_date)],
    ["Recurring Type", kindText(promo.type)],
    ["Recurring Value", discountText(promo.type, promo.value)],
    ["Starting Type", kindText(promo.firsttype)],
    ["Starting Value", discountText(promo.firsttype, promo.firstvalue)],
    [
      "Recurrence",
      promo.recurrence_details.map((r) => r.title).join(", ") || "None (a recurrence was removed)",
    ],
    ["Created By", vendor.business_name || vendor.vendor_name || vendor.email || "-"],
  ];
  return (
    <div className="space-y-5">
      <span className="inline-flex items-center gap-2">
        <StatusDot status={promo.status === "active" ? "active" : "disabled"} />
        {promo.status === "active" ? "Active" : "Inactive"}
      </span>
      <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt className="text-xs font-medium uppercase text-muted">{label}</dt>
            <dd className="break-words">{value}</dd>
          </div>
        ))}
      </dl>

      <section>
        <h3 className="mb-2 text-sm font-semibold">Medicines ({promo.product_ids.length})</h3>
        {promo.product_json.length === 0 ? (
          <p className="text-sm text-muted">No stores</p>
        ) : (
          <div className="max-h-64 overflow-auto rounded-md border border-border">
            <table className="w-full text-left text-sm">
              <thead className="bg-surface-muted">
                <tr>
                  <th className="px-3 py-2">Store Name</th>
                  <th className="px-3 py-2">Medicine Name</th>
                  <th className="px-3 py-2">SKU</th>
                </tr>
              </thead>
              <tbody>
                {promo.product_json.flatMap((store) =>
                  store.products.map((p, i) => (
                    <tr
                      key={`${store.store_id}-${p.product_id}`}
                      className="border-t border-border"
                    >
                      <td className="px-3 py-2">
                        {i === 0 ? (store.store_name ?? "No Store") : ""}
                      </td>
                      <td className="px-3 py-2">{p.product_name ?? "-"}</td>
                      <td className="px-3 py-2">{p.product_sku ?? "-"}</td>
                    </tr>
                  )),
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
