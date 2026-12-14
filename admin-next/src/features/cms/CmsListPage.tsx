"use client";

import { useQuery } from "@tanstack/react-query";
import { Pencil, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { Can } from "@/core/auth";
import { DELETE_CONFIRM, useConfirm } from "@/shared/confirm/ConfirmProvider";
import { useApiMutation } from "@/shared/hooks/useApiMutation";
import { DataTable, type Column } from "@/shared/list/DataTable";
import { Button } from "@/shared/ui/Button";
import { Card, CardBody } from "@/shared/ui/Card";
import { Loader } from "@/shared/ui/Loader";
import { Switch } from "@/shared/ui/Switch";
import { htmlToText } from "@/shared/utils/htmlText";
import { CMS_KEY, deleteCmsPage, fetchCmsPages, setCmsPageActive } from "./api";
import type { CmsPage } from "./types";

const MODULE = "CMS Pages";

/** The pages of the storefront (about us, terms ...): publish or hide, edit, delete (Angular `cms-pages-list`). */
export function CmsListPage() {
  const confirm = useConfirm();
  const pages = useQuery({ queryKey: [CMS_KEY], queryFn: ({ signal }) => fetchCmsPages(signal) });
  const toggle = useApiMutation({ run: setCmsPageActive, refresh: [[CMS_KEY]] });
  const remove = useApiMutation({ run: deleteCmsPage, refresh: [[CMS_KEY]] });

  async function onDelete(page: CmsPage) {
    if (
      await confirm({ ...DELETE_CONFIRM, text: `Are you sure you want to delete "${page.title}"?` })
    )
      remove.mutate(page.id);
  }

  const columns: Column<CmsPage>[] = [
    { key: "no", header: "S.No", cell: (_p, i) => i + 1, className: "w-12" },
    { key: "page", header: "Page", cell: (p) => p.page },
    { key: "title", header: "Title", cell: (p) => p.title },
    {
      key: "content",
      header: "Content",
      cell: (p) => <span className="text-muted">{htmlToText(p.content) || "—"}</span>,
      className: "max-w-md whitespace-normal",
    },
    {
      key: "status",
      header: "Status",
      cell: (p) => (
        <Can module={MODULE} action="EDIT" fallback={p.is_active ? "Published" : "Hidden"}>
          <Switch
            label={`${p.is_active ? "Hide" : "Publish"} ${p.title}`}
            checked={p.is_active}
            onCheckedChange={(active) => toggle.mutate({ id: p.id, active })}
          />
        </Can>
      ),
    },
    {
      key: "actions",
      header: "Action",
      cell: (p) => (
        <div className="flex gap-2">
          <Can module={MODULE} action="EDIT">
            <Button asChild size="sm" variant="primary" aria-label={`Edit ${p.title}`} title="Edit">
              <Link href={`/cms/cms-edit/${p.id}`}>
                <Pencil className="size-4" aria-hidden />
              </Link>
            </Button>
          </Can>
          <Can module={MODULE} action="DELETE">
            <Button
              size="sm"
              variant="danger"
              onClick={() => onDelete(p)}
              aria-label={`Delete ${p.title}`}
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
      {(pages.isPending || toggle.isPending || remove.isPending) && <Loader />}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-lg">CMS Pages List</h1>
        <Can module={MODULE} action="ADD">
          <Button asChild variant="success">
            <Link href="/cms/cms-create">
              <Plus className="size-4" aria-hidden /> Add CMS Page
            </Link>
          </Button>
        </Can>
      </div>
      <Card>
        <CardBody className="space-y-4">
          {pages.isError && (
            <p role="alert" className="text-danger">
              {pages.error.message}
            </p>
          )}
          <DataTable
            columns={columns}
            rows={pages.data ?? []}
            getRowId={(p) => p.id}
            emptyText="No pages created yet"
          />
        </CardBody>
      </Card>
    </>
  );
}
