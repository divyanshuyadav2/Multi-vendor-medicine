"use client";

import { Pencil, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { Can } from "@/core/auth";
import { DELETE_CONFIRM, useConfirm } from "@/shared/confirm/ConfirmProvider";
import { useApiMutation } from "@/shared/hooks/useApiMutation";
import { type Column } from "@/shared/list/DataTable";
import { ServerListTable } from "@/shared/list/ServerListTable";
import { Avatar } from "@/shared/ui/Avatar";
import { Button } from "@/shared/ui/Button";
import { Loader } from "@/shared/ui/Loader";
import { StatusDot, type Status } from "@/shared/ui/StatusDot";
import { deleteSubadmin, fetchSubadmins, SUBADMIN_KEY } from "./api";
import type { Subadmin } from "./types";

const MODULE = "Sub Admin";
const fullName = (m: Subadmin) => `${m.first_name ?? ""} ${m.last_name ?? ""}`.trim();
/** A draft is yellow, a working sub admin green, a switched off one red. */
const statusOf = (m: Subadmin): Status =>
  m.subadmin_status === 0 ? "draft" : m.status === 1 ? "active" : "disabled";

export function SubadminListPage() {
  const confirm = useConfirm();
  const remove = useApiMutation({
    run: deleteSubadmin,
    refresh: [[SUBADMIN_KEY]],
    successMessage: "Sub admin deleted successfully",
  });

  async function onDelete(member: Subadmin) {
    if (
      await confirm({
        ...DELETE_CONFIRM,
        text: `Are you sure you want to delete "${fullName(member)}"?`,
      })
    ) {
      remove.mutate(member.id);
    }
  }

  const columns: Column<Subadmin>[] = [
    { key: "no", header: "S.No", cell: (_row, index) => index + 1, className: "w-10" },
    {
      key: "name",
      header: "Name",
      sortKey: "first_name",
      cell: (m) => (
        <span className="inline-flex items-center gap-1.5">
          <StatusDot status={statusOf(m)} />
          <Avatar src={m.image_url} className="size-7" />
          {fullName(m)}
        </span>
      ),
    },
    {
      key: "position",
      header: "Employee Position",
      sortKey: "employee_position",
      cell: (m) => m.employee_position_name,
    },
    { key: "by", header: "Created by", cell: (m) => m.created_by_email ?? "-" },
    { key: "email", header: "Email", sortKey: "email", cell: (m) => m.email },
    {
      key: "phone",
      header: "Phone Number",
      cell: (m) => (m.mobile ? `${m.calling_code ?? ""} ${m.mobile}`.trim() : "-"),
    },
    {
      key: "actions",
      header: "Action",
      cell: (m) => (
        <div className="flex gap-1.5">
          <Can module={MODULE} action="EDIT">
            <Button
              asChild
              size="sm"
              variant="primary"
              aria-label={`Edit ${fullName(m)}`}
              title="Edit"
            >
              <Link href={`/subadmin/edit-subadmin/${m.id}`}>
                <Pencil className="size-4" aria-hidden />
              </Link>
            </Button>
          </Can>
          <Can module={MODULE} action="DELETE">
            <Button
              size="sm"
              variant="danger"
              onClick={() => onDelete(m)}
              aria-label={`Delete ${fullName(m)}`}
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
        <h1 className="text-lg">Sub Admin List</h1>
        <Can module={MODULE} action="ADD">
          <Button asChild variant="success">
            <Link href="/subadmin/add-subadmin">
              <Plus className="size-4" aria-hidden /> Add New Sub Admin
            </Link>
          </Button>
        </Can>
      </div>
      <ServerListTable
        queryKey={SUBADMIN_KEY}
        fetcher={fetchSubadmins}
        columns={columns}
        getRowId={(m) => m.id}
        emptyText="No sub admin created yet"
        alphabet
        dense
      />
    </>
  );
}
