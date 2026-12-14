"use client";

import { Eye, Pencil, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Can } from "@/core/auth";
import { shortDate } from "@/features/promocode/display";
import { DELETE_CONFIRM, useConfirm } from "@/shared/confirm/ConfirmProvider";
import { useApiMutation } from "@/shared/hooks/useApiMutation";
import { type Column } from "@/shared/list/DataTable";
import { ServerListTable } from "@/shared/list/ServerListTable";
import { Button } from "@/shared/ui/Button";
import { Loader } from "@/shared/ui/Loader";
import { StatusDot } from "@/shared/ui/StatusDot";
import { deleteRecurringPromo, fetchRecurringPromos, RECURRING_KEY } from "./api";
import { RecurringPromoDetailDialog } from "./RecurringPromoDetailDialog";
import { discountText, kindText } from "./recurringForm";
import type { RecurringPromo } from "./types";

const MODULE = "Promo Code";

export function RecurringPromoListPage() {
  const confirm = useConfirm();
  const remove = useApiMutation({ run: deleteRecurringPromo, refresh: [[RECURRING_KEY]] });
  const [viewing, setViewing] = useState<RecurringPromo | null>(null);

  async function onDelete(promo: RecurringPromo) {
    if (
      await confirm({ ...DELETE_CONFIRM, text: `Are you sure you want to delete "${promo.name}"?` })
    ) {
      remove.mutate(promo.id);
    }
  }

  const columns: Column<RecurringPromo>[] = [
    { key: "no", header: "#", sortKey: "id", cell: (_row, index) => index + 1, className: "w-16" },
    { key: "name", header: "Name", sortKey: "name", cell: (p) => p.name },
    {
      key: "vendor",
      header: "Created By",
      cell: (p) => p.vendor.business_name || p.vendor.vendor_name || p.vendor.email || "-",
    },
    { key: "type", header: "Type", sortKey: "type", cell: (p) => kindText(p.type) },
    {
      key: "value",
      header: "Value",
      sortKey: "value",
      cell: (p) => discountText(p.type, p.value),
    },
    {
      key: "start",
      header: "Start Date",
      sortKey: "start_date",
      cell: (p) => shortDate(p.start_date),
    },
    {
      key: "status",
      header: "Status",
      sortKey: "status",
      cell: (p) => (
        <span className="inline-flex items-center gap-2">
          <StatusDot status={p.status === "active" ? "active" : "disabled"} />
          {p.status === "active" ? "Active" : "Inactive"}
        </span>
      ),
    },
    {
      key: "actions",
      header: "Action",
      cell: (p) => (
        <div className="flex gap-2">
          <Can module={MODULE} action="EDIT">
            <Button asChild size="sm" variant="primary" aria-label={`Edit ${p.name}`} title="Edit">
              <Link href={`/recurring-purchases/edit-recurring-purchase/${p.id}`}>
                <Pencil className="size-4" aria-hidden />
              </Link>
            </Button>
          </Can>
          <Can module={MODULE} action="DELETE">
            <Button
              size="sm"
              variant="danger"
              onClick={() => onDelete(p)}
              aria-label={`Delete ${p.name}`}
              title="Delete"
            >
              <Trash2 className="size-4" aria-hidden />
            </Button>
          </Can>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setViewing(p)}
            aria-label={`View ${p.name}`}
            title="View"
          >
            <Eye className="size-4" aria-hidden />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <>
      {remove.isPending && <Loader />}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-lg">Recurring Purchase List</h1>
        <Can module={MODULE} action="ADD">
          <Button asChild variant="success">
            <Link href="/recurring-purchases/add-recurring-purchase">
              <Plus className="size-4" aria-hidden /> Add New Recurring Purchase
            </Link>
          </Button>
        </Can>
      </div>
      <ServerListTable
        queryKey={RECURRING_KEY}
        fetcher={fetchRecurringPromos}
        columns={columns}
        getRowId={(p) => p.id}
        emptyText="No recurring purchase created yet"
      />
      <RecurringPromoDetailDialog promo={viewing} onClose={() => setViewing(null)} />
    </>
  );
}
