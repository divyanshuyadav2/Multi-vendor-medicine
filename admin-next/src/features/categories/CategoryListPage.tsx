"use client";

import { Pencil, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { Can } from "@/core/auth";
import { DELETE_CONFIRM, useConfirm } from "@/shared/confirm/ConfirmProvider";
import { useApiMutation } from "@/shared/hooks/useApiMutation";
import { type Column } from "@/shared/list/DataTable";
import { ServerListTable } from "@/shared/list/ServerListTable";
import { Button } from "@/shared/ui/Button";
import { Loader } from "@/shared/ui/Loader";
import { CATEGORIES_KEY, deleteCategory, fetchCategories } from "./api";
import type { Category } from "./types";

const MODULE = "Category";

export function CategoryListPage() {
  const confirm = useConfirm();
  const remove = useApiMutation({ run: deleteCategory, refresh: [[CATEGORIES_KEY]] });

  async function onDelete(category: Category) {
    if (
      await confirm({
        ...DELETE_CONFIRM,
        text: `Are you sure you want to delete "${category.category_name}"?`,
      })
    ) {
      remove.mutate(category.id);
    }
  }

  const columns: Column<Category>[] = [
    { key: "no", header: "S.No", cell: (_row, index) => index + 1, className: "w-20" },
    {
      key: "image",
      header: "Image",
      cell: (c) =>
        c.image_url ? (
          // eslint-disable-next-line @next/next/no-img-element -- user-uploaded or remote address, no fixed size
          <img src={c.image_url} alt="" className="size-12 rounded object-cover" />
        ) : (
          "-"
        ),
    },
    { key: "name", header: "Category", sortKey: "category_name", cell: (c) => c.category_name },
    { key: "parent", header: "Parent", cell: (c) => c.parent_name || "Main Category" },
    {
      key: "status",
      header: "Status",
      cell: (c) => (c.status === 1 ? "Active" : "Inactive"),
    },
    {
      key: "actions",
      header: "Action",
      cell: (c) => (
        <div className="flex gap-2">
          <Can module={MODULE} action="EDIT">
            <Button
              asChild
              size="sm"
              variant="primary"
              aria-label={`Edit ${c.category_name}`}
              title="Edit"
            >
              <Link href={`/category/edit-category/${c.id}`}>
                <Pencil className="size-4" aria-hidden />
              </Link>
            </Button>
          </Can>
          <Can module={MODULE} action="DELETE">
            <Button
              size="sm"
              variant="danger"
              onClick={() => onDelete(c)}
              aria-label={`Delete ${c.category_name}`}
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
      {remove.isPending && <Loader />}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-lg">Category List</h1>
        <Can module={MODULE} action="ADD">
          <Button asChild variant="success">
            <Link href="/category/add-category">
              <Plus className="size-4" aria-hidden /> Add Category
            </Link>
          </Button>
        </Can>
      </div>
      <ServerListTable
        queryKey={CATEGORIES_KEY}
        fetcher={fetchCategories}
        columns={columns}
        getRowId={(c) => c.id}
        emptyText="No Category created yet"
        alphabet
      />
    </>
  );
}
