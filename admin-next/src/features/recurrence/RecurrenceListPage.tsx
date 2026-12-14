"use client";

import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import type { Recurrence } from "@/features/promocode/types";
import { RECURRENCES_KEY } from "@/features/promocode/api";
import { DELETE_CONFIRM, useConfirm } from "@/shared/confirm/ConfirmProvider";
import { useApiMutation } from "@/shared/hooks/useApiMutation";
import { type Column } from "@/shared/list/DataTable";
import { ServerListTable } from "@/shared/list/ServerListTable";
import { Button } from "@/shared/ui/Button";
import { Loader } from "@/shared/ui/Loader";
import { deleteRecurrence, fetchRecurrenceList, RECURRENCE_LIST_KEY } from "./api";
import { RecurrenceDialog } from "./RecurrenceDialog";

/** The recurrences promos can repeat at. Only admins reach this page (the server refuses everyone else). */
export function RecurrenceListPage() {
  const confirm = useConfirm();
  const remove = useApiMutation({
    run: deleteRecurrence,
    refresh: [[RECURRENCE_LIST_KEY], [RECURRENCES_KEY]],
  });
  // `undefined`: closed. `null`: adding. A recurrence: changing it.
  const [editing, setEditing] = useState<Recurrence | null | undefined>(undefined);

  async function onDelete(r: Recurrence) {
    if (
      await confirm({ ...DELETE_CONFIRM, text: `Are you sure you want to delete "${r.title}"?` })
    ) {
      remove.mutate(r.id);
    }
  }

  const columns: Column<Recurrence>[] = [
    { key: "no", header: "S.No", cell: (_row, index) => index + 1, className: "w-20" },
    { key: "name", header: "Name", sortKey: "title", cell: (r) => r.title },
    { key: "days", header: "Days", sortKey: "days", cell: (r) => r.days },
    { key: "on", header: "Created on", sortKey: "created_at", cell: (r) => r.created_at ?? "-" },
    {
      key: "actions",
      header: "Action",
      cell: (r) => (
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="primary"
            onClick={() => setEditing(r)}
            aria-label={`Edit ${r.title}`}
            title="Edit"
          >
            <Pencil className="size-4" aria-hidden />
          </Button>
          <Button
            size="sm"
            variant="danger"
            onClick={() => onDelete(r)}
            aria-label={`Delete ${r.title}`}
            title="Delete"
          >
            <Trash2 className="size-4" aria-hidden />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <>
      {remove.isPending && <Loader />}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-lg">Recurrence</h1>
        <Button variant="success" onClick={() => setEditing(null)}>
          <Plus className="size-4" aria-hidden /> Add Recurrence
        </Button>
      </div>
      <ServerListTable
        queryKey={RECURRENCE_LIST_KEY}
        fetcher={fetchRecurrenceList}
        columns={columns}
        getRowId={(r) => r.id}
        emptyText="No recurrence created yet"
      />
      <RecurrenceDialog
        open={editing !== undefined}
        recurrence={editing ?? null}
        onClose={() => setEditing(undefined)}
      />
    </>
  );
}
