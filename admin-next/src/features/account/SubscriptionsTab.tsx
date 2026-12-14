"use client";

import { useQuery } from "@tanstack/react-query";
import { Eye, Ban } from "lucide-react";
import { useState } from "react";
import { useSessionStore } from "@/core/auth";
import { useConfirm } from "@/shared/confirm/ConfirmProvider";
import { useApiMutation } from "@/shared/hooks/useApiMutation";
import { type Column } from "@/shared/list/DataTable";
import { ServerListTable } from "@/shared/list/ServerListTable";
import { useListParams } from "@/shared/list/useListParams";
import { Button } from "@/shared/ui/Button";
import { Modal } from "@/shared/ui/Modal";
import { cn } from "@/shared/utils/cn";
import { shortMoney } from "@/shared/utils/money";
import { cycleText, type Membership } from "./accountForm";
import {
  cancelMembership,
  fetchMembership,
  fetchSubscriptions,
  MEMBERSHIP_KEY,
  SUBSCRIPTIONS_KEY,
} from "./api";

const title = (text: string | null) => (text ? text.charAt(0).toUpperCase() + text.slice(1) : "—");
const cardText = (m: Membership) => {
  const card = m.payment_method_detail?.card;
  return card ? `${title(card.brand)} **** ${card.last4}` : "—";
};

/**
 * Membership History (the vendor and their staff) and Subscribers List (the admin): the subscriptions as the old list
 * showed them (store, plan, dates, card, status), with a View window and, for the vendor, Cancel on the active one.
 * The vendor also sees the plan that is waiting to start.
 */
export function SubscriptionsTab({ admin = false }: { admin?: boolean }) {
  const confirm = useConfirm();
  const isVendor = useSessionStore((s) => s.user?.user_type === "vendor");
  const { params } = useListParams();
  const [viewing, setViewing] = useState<Membership | null>(null);
  const end = useApiMutation({
    run: cancelMembership,
    refresh: [[SUBSCRIPTIONS_KEY], [MEMBERSHIP_KEY]],
  });
  const upcoming = useQuery({
    queryKey: [MEMBERSHIP_KEY],
    queryFn: ({ signal }) => fetchMembership(signal),
    enabled: !admin,
  });

  async function askEnd(id: string) {
    const yes = await confirm({
      title: "Cancel membership",
      text: "Your membership ends now and the plan will not renew. Are you sure?",
      confirmText: "Cancel membership",
      tone: "danger",
    });
    if (yes) end.mutate(id);
  }

  const columns: Column<Membership>[] = [
    {
      key: "no",
      header: "S.No",
      cell: (_r, i) => (params.page - 1) * params.perPage + i + 1,
      className: "w-12",
    },
    ...(admin
      ? ([
          { key: "vendor", header: "Vendor", cell: (r) => r.vendor_email ?? "—" },
        ] as Column<Membership>[])
      : []),
    { key: "store", header: "Store Name", cell: (r) => r.store_name ?? "—" },
    {
      key: "plan_nickname",
      sortKey: "plan_nickname",
      header: "Current Plan",
      cell: (r) => r.plan_nickname ?? "—",
    },
    {
      key: "plan_period_start",
      sortKey: "plan_period_start",
      header: "Start Date",
      cell: (r) => r.plan_period_start ?? "—",
    },
    {
      key: "plan_period_end",
      sortKey: "plan_period_end",
      header: "End Date",
      cell: (r) => r.plan_period_end ?? "—",
    },
    { key: "card", header: "Credit Card", cell: cardText },
    {
      key: "status",
      header: "Status",
      cell: (r) => (
        <span
          className={cn(
            "inline-block rounded-full px-2.5 py-0.5 text-xs font-medium",
            r.status === "active" ? "bg-success/15 text-success" : "bg-danger/15 text-danger",
          )}
        >
          {title(r.status)}
        </span>
      ),
    },
    {
      key: "action",
      header: "Action",
      cell: (r) => (
        <span className="inline-flex items-center gap-2">
          <button
            type="button"
            title="View"
            aria-label="View"
            className="rounded bg-success p-1.5 text-white"
            onClick={() => setViewing(r)}
          >
            <Eye className="size-4" aria-hidden />
          </button>
          {isVendor && !admin && r.status === "active" && (
            <button
              type="button"
              title="Cancel"
              aria-label="Cancel membership"
              className="rounded bg-danger p-1.5 text-white"
              onClick={() => askEnd(r.stripe_subscription_id)}
            >
              <Ban className="size-4" aria-hidden />
            </button>
          )}
        </span>
      ),
    },
  ];

  const pending = upcoming.data?.pending;
  const current = upcoming.data?.membership;
  return (
    <div className="space-y-6">
      <ServerListTable
        queryKey={SUBSCRIPTIONS_KEY}
        fetcher={fetchSubscriptions}
        columns={columns}
        getRowId={(r) => r.id}
        emptyText="No Subscription yet"
        alphabet
        bare
      />
      {!admin && pending && current && (
        <section className="space-y-3">
          <h3 className="text-base font-semibold">Upcoming Plan</h3>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left">
                <th className="py-2">Store Name</th>
                <th>Upcoming Plan</th>
                <th>Starts</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="py-2">{current.store_name ?? "—"}</td>
                <td>{pending.plan_nickname}</td>
                <td>{pending.activates_at ?? "—"}</td>
                <td>
                  <span className="rounded-full bg-warning/20 px-2.5 py-0.5 text-xs font-medium">
                    Scheduled
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </section>
      )}
      {viewing && (
        <Modal
          open
          onOpenChange={(open) => !open && setViewing(null)}
          title="Subscription Details"
          footer={
            <Button type="button" size="sm" variant="secondary" onClick={() => setViewing(null)}>
              Close
            </Button>
          }
        >
          <dl className="grid gap-3 sm:grid-cols-2">
            {(
              [
                ["Store Name", viewing.store_name],
                ["Plan", viewing.plan_nickname],
                [
                  "Price",
                  `${shortMoney(viewing.plan_amount)} ${cycleText({ interval: viewing.plan_interval, interval_count: viewing.plan_interval_count })}`,
                ],
                ["Start Date", viewing.plan_period_start],
                ["End Date", viewing.plan_period_end],
                ["Payer Email", viewing.payer_email],
                ["Credit Card", cardText(viewing)],
                ["Status", title(viewing.status)],
              ] as const
            ).map(([label, value]) => (
              <div key={label}>
                <dt className="text-sm text-muted">{label}</dt>
                <dd className="mt-1 rounded-md border border-border bg-surface-muted px-3 py-2">
                  {value || "—"}
                </dd>
              </div>
            ))}
          </dl>
        </Modal>
      )}
    </div>
  );
}
