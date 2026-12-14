"use client";

import { Eye, Pencil, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Can, useSessionStore } from "@/core/auth";
import { DELETE_CONFIRM, useConfirm } from "@/shared/confirm/ConfirmProvider";
import { useApiMutation } from "@/shared/hooks/useApiMutation";
import { type Column } from "@/shared/list/DataTable";
import { ServerListTable } from "@/shared/list/ServerListTable";
import { Button } from "@/shared/ui/Button";
import { Loader } from "@/shared/ui/Loader";
import { StatusDot } from "@/shared/ui/StatusDot";
import { deleteStore, storeListFetcher, STORES_KEY } from "./api";
import { StoreViewDialog } from "./StoreViewDialog";
import type { StoreRow } from "./types";

const MODULE = "Store";
const PANAMA = 2;

/** The store list. With `supplierId` it lists one owner's stores (the vendor list's "Stores" button). */
export function StoreListPage({ supplierId }: { supplierId?: string }) {
  const confirm = useConfirm();
  const countryId = useSessionStore((s) => s.user?.country_id);
  const queryKey = supplierId ? `${STORES_KEY}-owner-${supplierId}` : STORES_KEY;
  const fetcher = useMemo(() => storeListFetcher(supplierId), [supplierId]);
  const remove = useApiMutation({
    run: deleteStore,
    refresh: [[queryKey]],
    successMessage: "Store deleted successfully",
  });
  const [viewing, setViewing] = useState<number | null>(null);

  async function onDelete(store: StoreRow) {
    if (
      await confirm({
        ...DELETE_CONFIRM,
        text: `Are you sure you want to delete "${store.store_name || "this draft"}"?`,
      })
    ) {
      remove.mutate(store.id);
    }
  }

  const panama = countryId === PANAMA;
  const columns: Column<StoreRow>[] = [
    { key: "no", header: "S.No", cell: (_row, index) => index + 1, className: "w-20" },
    {
      key: "name",
      header: "Store Name",
      sortKey: "store_name",
      cell: (s) => (
        <span className="inline-flex items-center gap-2">
          <StatusDot status={s.status === 0 ? "draft" : "active"} />
          {s.store_name || <span className="text-muted">-</span>}
        </span>
      ),
    },
    { key: "city", header: panama ? "District" : "City", sortKey: "city", cell: (s) => s.city },
    ...(panama
      ? [
          {
            key: "township",
            header: "Township",
            sortKey: "township",
            cell: (s: StoreRow) => s.township,
          },
          {
            key: "neighborhood",
            header: "Neighborhood",
            sortKey: "neighborhood",
            cell: (s: StoreRow) => s.neighborhood,
          },
        ]
      : []),
    {
      key: "email",
      header: "Email",
      // takes the spare width, so the table fills its card instead of leaving a gap after the last column
      className: "w-full",
      cell: (s) => s.email ?? "-",
    },
    {
      key: "phone",
      header: "Phone Number",
      cell: (s) => (s.mobile ? `${s.calling_code ?? ""}${s.mobile}` : "-"),
    },
    {
      key: "actions",
      header: "Action",
      cell: (s) => (
        <div className="flex gap-2">
          <Can module={MODULE} action="EDIT">
            <Button
              asChild
              size="sm"
              variant="primary"
              aria-label={`Edit ${s.store_name}`}
              title="Edit"
            >
              <Link href={`/store/edit-store/${s.id}?status=${s.status}`}>
                <Pencil className="size-4" aria-hidden />
              </Link>
            </Button>
          </Can>
          <Can module={MODULE} action="DELETE">
            <Button
              size="sm"
              variant="danger"
              onClick={() => onDelete(s)}
              aria-label={`Delete ${s.store_name}`}
              title="Delete"
            >
              <Trash2 className="size-4" aria-hidden />
            </Button>
          </Can>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => setViewing(s.id)}
            aria-label={`View ${s.store_name}`}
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
        <h1 className="text-lg">Store List</h1>
        <Can module={MODULE} action="ADD">
          <Button asChild variant="success">
            <Link href="/store/add-store">
              <Plus className="size-4" aria-hidden /> Add New Store
            </Link>
          </Button>
        </Can>
      </div>
      <ServerListTable
        queryKey={queryKey}
        fetcher={fetcher}
        columns={columns}
        getRowId={(s) => s.id}
        emptyText="No store created yet"
        alphabet
        dense
      />
      <StoreViewDialog storeId={viewing} onClose={() => setViewing(null)} />
    </>
  );
}
