"use client";

import { Eye, Pencil, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Can } from "@/core/auth";
import { DELETE_CONFIRM, useConfirm } from "@/shared/confirm/ConfirmProvider";
import { useApiMutation } from "@/shared/hooks/useApiMutation";
import { type Column } from "@/shared/list/DataTable";
import { ServerListTable } from "@/shared/list/ServerListTable";
import { Button } from "@/shared/ui/Button";
import { Loader } from "@/shared/ui/Loader";
import { StatusDot } from "@/shared/ui/StatusDot";
import { deletePromoCode, fetchPromoCodes, PROMOS_KEY } from "./api";
import { discountText, shortDate, typeText } from "./display";
import { PromoCodeDetailDialog } from "./PromoCodeDetailDialog";
import type { PromoCode } from "./types";

const MODULE = "Promo Code";

export function PromoCodeListPage() {
  const confirm = useConfirm();
  const remove = useApiMutation({ run: deletePromoCode, refresh: [[PROMOS_KEY]] });
  const [viewing, setViewing] = useState<PromoCode | null>(null);

  async function onDelete(promo: PromoCode) {
    if (
      await confirm({ ...DELETE_CONFIRM, text: `Are you sure you want to delete "${promo.name}"?` })
    ) {
      remove.mutate(promo.id);
    }
  }

  const columns: Column<PromoCode>[] = [
    { key: "no", header: "S.No", cell: (_row, index) => index + 1, className: "w-16" },
    { key: "name", header: "Name", sortKey: "name", cell: (p) => p.name },
    { key: "code", header: "Promo Code", sortKey: "coupon_code", cell: (p) => p.coupon_code },
    { key: "desc", header: "Description", cell: (p) => p.description || "-" },
    {
      key: "start",
      header: "Start Date",
      sortKey: "start_date",
      cell: (p) => shortDate(p.start_date),
    },
    { key: "end", header: "End Date", sortKey: "end_date", cell: (p) => shortDate(p.end_date) },
    { key: "type", header: "Type", sortKey: "type", cell: (p) => typeText(p.type) },
    { key: "value", header: "Value", sortKey: "value", cell: (p) => discountText(p) },
    {
      key: "status",
      header: "Status",
      cell: (p) => (
        <span className="inline-flex items-center gap-2">
          <StatusDot status={p.status ? "active" : "disabled"} />
          {p.status ? "Active" : "Inactive"}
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
              <Link href={`/promocode/edit-promocode/${p.id}`}>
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
        <h1 className="text-lg">Promo Code List</h1>
        <Can module={MODULE} action="ADD">
          <Button asChild variant="success">
            <Link href="/promocode/add-promocode">
              <Plus className="size-4" aria-hidden /> Add Promo Code
            </Link>
          </Button>
        </Can>
      </div>
      <ServerListTable
        queryKey={PROMOS_KEY}
        fetcher={fetchPromoCodes}
        columns={columns}
        getRowId={(p) => p.id}
        emptyText="No Promo Code created yet"
      />
      <PromoCodeDetailDialog promo={viewing} onClose={() => setViewing(null)} />
    </>
  );
}
