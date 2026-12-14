"use client";

import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Can } from "@/core/auth";
import { DELETE_CONFIRM, useConfirm } from "@/shared/confirm/ConfirmProvider";
import { useApiMutation } from "@/shared/hooks/useApiMutation";
import { type Column } from "@/shared/list/DataTable";
import { ServerListTable } from "@/shared/list/ServerListTable";
import { useListParams } from "@/shared/list/useListParams";
import { Button } from "@/shared/ui/Button";
import { htmlToText } from "@/shared/utils/htmlText";
import { deleteTemplate, fetchTemplates, TEMPLATES_KEY } from "./api";
import { TemplateDialog } from "./TemplateDialog";
import type { MailTemplate } from "./types";

const MODULE = "Mail Management";

/** The mail templates (Angular `custom-mail`): search, A-Z, add, edit and delete. */
export function TemplatesPage() {
  const confirm = useConfirm();
  const { params } = useListParams();
  // `undefined`: closed, `null`: a new template, a template: being changed
  const [editing, setEditing] = useState<MailTemplate | null | undefined>(undefined);
  const remove = useApiMutation({
    run: deleteTemplate,
    refresh: [[TEMPLATES_KEY]],
    successMessage: "Mail template deleted successfully",
  });

  async function onDelete(t: MailTemplate) {
    if (await confirm({ ...DELETE_CONFIRM, text: `Are you sure you want to delete "${t.title}"?` }))
      remove.mutate(t.id);
  }

  const columns: Column<MailTemplate>[] = [
    {
      key: "no",
      header: "S.No",
      cell: (_t, i) => (params.page - 1) * params.perPage + i + 1,
      className: "w-12",
    },
    { key: "title", header: "Title", sortKey: "title", cell: (t) => t.title },
    { key: "subject", header: "Subject", cell: (t) => t.subject },
    {
      key: "body",
      header: "Body",
      cell: (t) => <span className="text-muted">{htmlToText(t.body, 120)}</span>,
      className: "max-w-xs whitespace-normal",
    },
    {
      key: "footer",
      header: "Footer",
      cell: (t) => <span className="text-muted">{htmlToText(t.footer, 60)}</span>,
      className: "max-w-[10rem] whitespace-normal break-all",
    },
    {
      key: "updated",
      header: "Updated On",
      sortKey: "updated_at",
      cell: (t) => t.updated_at ?? "—",
    },
    {
      key: "actions",
      header: "Action",
      cell: (t) => (
        <div className="flex gap-2">
          <Can module={MODULE} action="EDIT">
            <Button
              size="sm"
              variant="primary"
              onClick={() => setEditing(t)}
              aria-label={`Edit ${t.title}`}
              title="Edit"
            >
              <Pencil className="size-4" aria-hidden />
            </Button>
          </Can>
          <Can module={MODULE} action="DELETE">
            <Button
              size="sm"
              variant="danger"
              onClick={() => onDelete(t)}
              aria-label={`Delete ${t.title}`}
              title="Delete"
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
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-lg">Custom Mail Templates</h1>
        <Can module={MODULE} action="ADD">
          <Button variant="success" onClick={() => setEditing(null)}>
            <Plus className="size-4" aria-hidden /> Custom Mail Templates
          </Button>
        </Can>
      </div>
      <ServerListTable
        queryKey={TEMPLATES_KEY}
        fetcher={fetchTemplates}
        columns={columns}
        getRowId={(t) => t.id}
        emptyText="No Data"
        alphabet
      />
      <TemplateDialog
        open={editing !== undefined}
        template={editing ?? null}
        onClose={() => setEditing(undefined)}
      />
    </>
  );
}
