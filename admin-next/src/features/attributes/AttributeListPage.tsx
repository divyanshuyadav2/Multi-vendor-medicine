"use client";

import { Boxes, List, Pencil, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { Can } from "@/core/auth";
import { DELETE_CONFIRM, useConfirm } from "@/shared/confirm/ConfirmProvider";
import { useApiMutation } from "@/shared/hooks/useApiMutation";
import { type Column } from "@/shared/list/DataTable";
import { ServerListTable } from "@/shared/list/ServerListTable";
import { Button } from "@/shared/ui/Button";
import { Loader } from "@/shared/ui/Loader";
import { ATTRIBUTES_KEY, deleteAttribute, fetchAttributes } from "./api";
import type { Attribute } from "./types";

const MODULE = "Product Attribute";

export function AttributeListPage() {
  const confirm = useConfirm();
  const remove = useApiMutation({ run: deleteAttribute, refresh: [[ATTRIBUTES_KEY]] });

  async function onDelete(attribute: Attribute) {
    if (
      await confirm({
        ...DELETE_CONFIRM,
        text: `Are you sure you want to delete "${attribute.attribute_name}"?`,
      })
    ) {
      remove.mutate(attribute.id);
    }
  }

  const columns: Column<Attribute>[] = [
    { key: "no", header: "S.No", cell: (_row, index) => index + 1, className: "w-20" },
    { key: "name", header: "Name", sortKey: "attribute_name", cell: (a) => a.attribute_name },
    {
      key: "created",
      header: "Created At",
      sortKey: "created_at",
      cell: (a) => a.created_at ?? "-",
    },
    {
      key: "actions",
      header: "Action",
      className: "w-px whitespace-nowrap text-center",
      cell: (a) => (
        <div className="flex justify-center gap-2">
          <Can module={MODULE} action="EDIT">
            <Button
              asChild
              size="sm"
              variant="primary"
              aria-label={`Edit ${a.attribute_name}`}
              title="Edit"
            >
              <Link href={`/attribute/edit-attribute/${a.id}`}>
                <Pencil className="size-4" aria-hidden />
              </Link>
            </Button>
          </Can>
          <Can module={MODULE} action="DELETE">
            <Button
              size="sm"
              variant="danger"
              onClick={() => onDelete(a)}
              aria-label={`Delete ${a.attribute_name}`}
              title="Delete"
            >
              <Trash2 className="size-4" aria-hidden />
            </Button>
          </Can>
          <Can module="Product" action="VIEW">
            <Button
              asChild
              size="sm"
              variant="secondary"
              aria-label={`View medicines of ${a.attribute_name}`}
              title="View medicines"
            >
              <Link href={`/attribute/attribute-products/${a.id}`}>
                <Boxes className="size-4" aria-hidden />
              </Link>
            </Button>
          </Can>
          <Can module={MODULE} action="VIEW">
            <Button
              asChild
              size="sm"
              variant="success"
              aria-label={`Values of ${a.attribute_name}`}
              title="Attribute value"
            >
              <Link href={`/attribute/attribute-value/${a.id}`}>
                <List className="size-4" aria-hidden />
              </Link>
            </Button>
          </Can>
        </div>
      ),
    },
  ];

  return (
    <>
      {remove.isPending && <Loader />}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-lg">Attribute List</h1>
        <Can module={MODULE} action="ADD">
          <Button asChild variant="success">
            <Link href="/attribute/add-attribute">
              <Plus className="size-4" aria-hidden /> Add Attribute
            </Link>
          </Button>
        </Can>
      </div>
      <ServerListTable
        queryKey={ATTRIBUTES_KEY}
        fetcher={fetchAttributes}
        columns={columns}
        getRowId={(a) => a.id}
        emptyText="No product attribute created yet"
      />
    </>
  );
}
