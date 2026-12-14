"use client";

import { useState } from "react";
import { Button } from "@/shared/ui/Button";
import { Modal } from "@/shared/ui/Modal";
import { StatusDot } from "@/shared/ui/StatusDot";
import { money } from "@/shared/utils/money";
import { discountText, shortDate, typeText } from "./display";
import type { PromoCode } from "./types";

const STEP = 5;
const unlimited = (n: number | null) => (n === null ? "No limit" : String(n));

/** Read-only details of one promo code (Angular `promo-code-popup`). */
export function PromoCodeDetailDialog({
  promo,
  onClose,
}: {
  promo: PromoCode | null;
  onClose: () => void;
}) {
  return (
    <Modal
      open={promo !== null}
      onOpenChange={(open) => !open && onClose()}
      title="Promo Code Details"
      size="lg"
    >
      {promo && <Details key={promo.id} promo={promo} />}
    </Modal>
  );
}

function Details({ promo }: { promo: PromoCode }) {
  const [shown, setShown] = useState(STEP);
  const rows: [string, React.ReactNode][] = [
    ["Name", promo.name],
    ["Promo Code", promo.coupon_code],
    ["Type", typeText(promo.type)],
    ["Value", discountText(promo)],
    ["Start Date", shortDate(promo.start_date)],
    ["End Date", shortDate(promo.end_date)],
    ["Recurrence", promo.recurrence ?? "Does not repeat"],
    ["Recurring Days", promo.recurring_days ?? "-"],
    ["Max Amount", promo.max_value === null ? "No limit" : money(promo.max_value)],
    ["Max Frequency", unlimited(promo.max_frequency)],
    ["Max Frequency per user", unlimited(promo.max_user_frequency)],
    ["Description", promo.description || "-"],
  ];
  return (
    <div className="space-y-5">
      <span className="inline-flex items-center gap-2">
        <StatusDot status={promo.status ? "active" : "disabled"} />
        {promo.status ? "Active" : "Inactive"}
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
        <h3 className="mb-2 text-sm font-semibold">Medicines ({promo.products.length})</h3>
        <div className="max-h-56 overflow-auto rounded-md border border-border">
          <table className="w-full text-left text-sm">
            <thead className="bg-surface-muted">
              <tr>
                <th className="px-3 py-2">Medicine Name</th>
                <th className="px-3 py-2">SKU</th>
                <th className="px-3 py-2">Store Branch</th>
              </tr>
            </thead>
            <tbody>
              {promo.products.map((p) => (
                <tr key={p.id} className="border-t border-border">
                  <td className="px-3 py-2">{p.product_name ?? "-"}</td>
                  <td className="px-3 py-2">{p.sku ?? "-"}</td>
                  <td className="px-3 py-2">{p.store_name ?? "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h3 className="mb-2 text-sm font-semibold">Next Schedules</h3>
        {promo.next_schedules.length === 0 ? (
          <p className="text-sm text-muted">This promo code does not repeat.</p>
        ) : (
          <>
            <ul className="space-y-1 text-sm">
              {promo.next_schedules.slice(0, shown).map((s) => (
                <li key={s.start}>
                  {s.start} <span className="text-muted">to</span> {s.end}
                </li>
              ))}
            </ul>
            <div className="mt-2 flex gap-2">
              {promo.next_schedules.length > shown && (
                <Button size="sm" variant="outline" onClick={() => setShown(shown + STEP)}>
                  Show More
                </Button>
              )}
              {shown > STEP && (
                <Button size="sm" variant="outline" onClick={() => setShown(STEP)}>
                  Show Less
                </Button>
              )}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
