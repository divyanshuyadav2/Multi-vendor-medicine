"use client";

import { Eye, Pencil, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { Can } from "@/core/auth";
import { DELETE_CONFIRM, useConfirm } from "@/shared/confirm/ConfirmProvider";
import { useApiMutation } from "@/shared/hooks/useApiMutation";
import { type Column } from "@/shared/list/DataTable";
import { ServerListTable } from "@/shared/list/ServerListTable";
import { Button } from "@/shared/ui/Button";
import { Loader } from "@/shared/ui/Loader";
import { deleteRole, fetchRoles, ROLES_KEY } from "./api";
import type { Role } from "./types";

const MODULE = "Role management";

export function RoleListPage() {
  const confirm = useConfirm();
  const remove = useApiMutation({ run: deleteRole, refresh: [[ROLES_KEY]] });

  async function onDelete(role: Role) {
    if (
      await confirm({ ...DELETE_CONFIRM, text: `Are you sure you want to delete "${role.name}"?` })
    ) {
      remove.mutate(role.id);
    }
  }

  const columns: Column<Role>[] = [
    { key: "no", header: "S.No", cell: (_row, index) => index + 1, className: "w-20" },
    { key: "name", header: "Role", sortKey: "name", cell: (r) => r.name },
    { key: "by", header: "Created by", sortKey: "createdby", cell: (r) => r.guard_name },
    { key: "on", header: "Created on", sortKey: "createdat", cell: (r) => r.created_at ?? "-" },
    {
      key: "actions",
      header: "Action",
      cell: (r) =>
        r.editable === false ? (
          <div className="flex items-center gap-2">
            <Can module={MODULE} action="EDIT">
              <Button
                asChild
                size="sm"
                variant="outline"
                aria-label={`View ${r.name}`}
                title="View the permissions of this role"
              >
                <Link href={`/role-management/edit-role/${r.id}`}>
                  <Eye className="size-4" aria-hidden />
                </Link>
              </Button>
            </Can>
            <span
              className="text-sm text-muted"
              title={
                r.guard_name === "System"
                  ? "A built-in role: nobody can change it"
                  : "Only the person who created this role, or an administrator, can change it"
              }
            >
              View only
            </span>
          </div>
        ) : (
          <div className="flex gap-2">
            <Can module={MODULE} action="EDIT">
              <Button
                asChild
                size="sm"
                variant="primary"
                aria-label={`Edit ${r.name}`}
                title="Edit"
              >
                <Link href={`/role-management/edit-role/${r.id}`}>
                  <Pencil className="size-4" aria-hidden />
                </Link>
              </Button>
            </Can>
            <Can module={MODULE} action="DELETE">
              <Button
                size="sm"
                variant="danger"
                onClick={() => onDelete(r)}
                aria-label={`Delete ${r.name}`}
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
        <h1 className="text-lg">Role List</h1>
        <Can module={MODULE} action="ADD">
          <Button asChild variant="success">
            <Link href="/role-management/create-role">
              <Plus className="size-4" aria-hidden /> Add New Role
            </Link>
          </Button>
        </Can>
      </div>
      <ServerListTable
        queryKey={ROLES_KEY}
        fetcher={fetchRoles}
        columns={columns}
        getRowId={(r) => r.id}
        emptyText="No role created yet"
      />
    </>
  );
}
