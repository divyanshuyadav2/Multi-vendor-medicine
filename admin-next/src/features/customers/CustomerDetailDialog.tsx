"use client";

import { Avatar } from "@/shared/ui/Avatar";
import { Modal } from "@/shared/ui/Modal";
import { StatusDot } from "@/shared/ui/StatusDot";
import type { Customer } from "./types";

/** Read-only details of one customer (Angular `user-details-popup`). */
export function CustomerDetailDialog({
  customer,
  onClose,
}: {
  customer: Customer | null;
  onClose: () => void;
}) {
  const rows: [string, React.ReactNode][] = customer
    ? [
        ["Email", customer.email],
        [
          "Mobile",
          customer.mobile ? `${customer.calling_code ?? ""} ${customer.mobile}`.trim() : null,
        ],
        ["Gender", customer.gender],
        ["Date of Birth", customer.dob],
        ["Created at", customer.created_at],
        ["Address", [customer.address, customer.address_1].filter(Boolean).join(", ")],
        ["Landmark", customer.landmark],
        ["City", customer.city],
        ["State", customer.state],
        ["Country", customer.country],
        ["Zip Code", customer.zip_code],
      ]
    : [];
  const name = customer
    ? `${customer.first_name ?? ""} ${customer.last_name ?? ""}`.trim()
    : "Customer";
  return (
    <Modal
      open={customer !== null}
      onOpenChange={(open) => !open && onClose()}
      title={name}
      size="md"
    >
      {customer && (
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <Avatar src={customer.image_url} className="size-16" />
            <span className="inline-flex items-center gap-2">
              <StatusDot status={customer.status === 1 ? "active" : "disabled"} />
              {customer.status === 1 ? "Active" : "Inactive"}
            </span>
          </div>
          <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
            {rows
              .filter(([, value]) => value !== null && value !== undefined && value !== "")
              .map(([label, value]) => (
                <div key={label} className="min-w-0">
                  <dt className="text-xs text-muted">{label}</dt>
                  <dd className="break-words">{value}</dd>
                </div>
              ))}
          </dl>
        </div>
      )}
    </Modal>
  );
}
