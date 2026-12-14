"use client";

import { useQuery } from "@tanstack/react-query";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { Can } from "@/core/auth";
import { DELETE_CONFIRM, useConfirm } from "@/shared/confirm/ConfirmProvider";
import { useApiMutation } from "@/shared/hooks/useApiMutation";
import { PageTitle } from "@/shared/layout/PageTitle";
import { type Column } from "@/shared/list/DataTable";
import { ServerListTable } from "@/shared/list/ServerListTable";
import { Button } from "@/shared/ui/Button";
import { Loader } from "@/shared/ui/Loader";
import { ATTRIBUTES_KEY, fetchAttribute } from "./api";
import { AttributeValueDialog } from "./AttributeValueDialog";
import { deleteValue, fetchValues, valuesKey } from "./valueApi";
import type { AttributeValueRow } from "./types";

const MODULE = "Product Attribute";

/** The values of one attribute (for Size: 36, 37, 38 ...), with add, edit and delete. */
export function AttributeValuesPage({ attributeId }: { attributeId: number }) {
  const fetcher = useMemo(() => fetchValues(attributeId), [attributeId]);
  const attribute = useQuery({
    queryKey: [ATTRIBUTES_KEY, "one", attributeId],
    queryFn: ({ signal }) => fetchAttribute(attributeId, signal),
  });
  const confirm = useConfirm();
  const remove = useApiMutation({ run: deleteValue, refresh: [[valuesKey(attributeId)]] });
  const [dialog, setDialog] = useState<{ open: boolean; value: AttributeValueRow | null }>({
    open: false,
    value: null,
  });

  async function onDelete(row: AttributeValueRow) {
    if (
      await confirm({
        ...DELETE_CONFIRM,
        text: `Are you sure you want to delete "${row.attribute_value_name}"?`,
      })
    ) {
      remove.mutate(row.id);
    }
  }

  const columns: Column<AttributeValueRow>[] = [
    { key: "no", header: "S.No", cell: (_row, index) => index + 1, className: "w-20" },
    {
      key: "value",
      header: "Value",
      sortKey: "attribute_value_name",
      cell: (v) => v.attribute_value_name,
    },
    {
      key: "created",
      header: "Created At",
      sortKey: "created_at",
      cell: (v) => v.created_at ?? "-",
    },
    {
      key: "actions",
      header: "Action",
      className: "w-px whitespace-nowrap text-center",
      cell: (v) => (
        <div className="flex justify-center gap-2">
          <Can module={MODULE} action="EDIT">
            <Button
              size="sm"
              aria-label={`Edit ${v.attribute_value_name}`}
              title="Edit"
              onClick={() => setDialog({ open: true, value: v })}
            >
              <Pencil className="size-4" aria-hidden />
            </Button>
          </Can>
          <Can module={MODULE} action="DELETE">
            <Button
              size="sm"
              variant="danger"
              aria-label={`Delete ${v.attribute_value_name}`}
              title="Delete"
              onClick={() => onDelete(v)}
            >
              <Trash2 className="size-4" aria-hidden />
            </Button>
          </Can>
        </div>
      ),
    },
  ];

  return (
    <>
      {remove.isPending && <Loader />}
      <PageTitle
        title={
          attribute.data ? `Attribute Value: ${attribute.data.attribute_name}` : "Attribute Value"
        }
        breadcrumbs={[
          { label: "Product Attribute", href: "/attribute/attribute-list" },
          { label: "Attribute Value", active: true },
        ]}
      />
      <div className="mb-4 flex justify-end">
        <Can module={MODULE} action="ADD">
          <Button variant="success" onClick={() => setDialog({ open: true, value: null })}>
            <Plus className="size-4" aria-hidden /> Add Attribute Value
          </Button>
        </Can>
      </div>
      <ServerListTable
        queryKey={valuesKey(attributeId)}
        fetcher={fetcher}
        columns={columns}
        getRowId={(v) => v.id}
        emptyText="No attribute value created yet"
      />
      <AttributeValueDialog
        attributeId={attributeId}
        value={dialog.value}
        open={dialog.open}
        onOpenChange={(open) => setDialog((d) => ({ ...d, open }))}
      />
    </>
  );
}
