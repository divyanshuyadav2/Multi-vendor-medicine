"use client";

import { Eye, Pencil, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Can } from "@/core/auth";
import { DELETE_CONFIRM, useConfirm } from "@/shared/confirm/ConfirmProvider";
import { useApiMutation } from "@/shared/hooks/useApiMutation";
import { type Column } from "@/shared/list/DataTable";
import { ServerListTable } from "@/shared/list/ServerListTable";
import { Avatar } from "@/shared/ui/Avatar";
import { Button } from "@/shared/ui/Button";
import { Loader } from "@/shared/ui/Loader";
import { StatusDot } from "@/shared/ui/StatusDot";
import { deleteStaff, fetchStaffList, STAFF_KEY } from "./api";
import { StaffDetailDialog } from "./StaffDetailDialog";
import type { StaffMember } from "./types";

const MODULE = "Staff Member";
const fullName = (m: StaffMember) => `${m.first_name ?? ""} ${m.last_name ?? ""}`.trim();

export function StaffListPage() {
  const confirm = useConfirm();
  const remove = useApiMutation({
    run: deleteStaff,
    refresh: [[STAFF_KEY]],
    successMessage: "Staff deleted successfully",
  });
  const [viewing, setViewing] = useState<StaffMember | null>(null);

  async function onDelete(member: StaffMember) {
    if (
      await confirm({
        ...DELETE_CONFIRM,
        text: `Are you sure you want to delete "${fullName(member)}"?`,
      })
    ) {
      remove.mutate(member.id);
    }
  }

  const columns: Column<StaffMember>[] = [
    { key: "no", header: "S.No", cell: (_row, index) => index + 1, className: "w-10" },
    {
      key: "position",
      header: "Employee Position",
      sortKey: "employee_position",
      cell: (m) => m.employee_position_name,
    },
    {
      key: "name",
      header: "Name",
      sortKey: "first_name",
      cell: (m) => (
        <span className="inline-flex items-center gap-1.5">
          <StatusDot status={m.status === 1 ? "active" : "disabled"} />
          <Avatar src={m.image_url} className="size-7" />
          {fullName(m)}
        </span>
      ),
    },
    {
      key: "stores",
      header: "Affiliated Stores",
      cell: (m) => (m.store_name.length > 0 ? m.store_name.join(", ") : "-"),
    },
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
              <Link href={`/staff-member/edit-staff-member/${m.id}`}>
                <Pencil className="size-4" aria-hidden />
              </Link>
            </Button>
          </Can>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => setViewing(m)}
            aria-label={`View ${fullName(m)}`}
            title="View"
          >
            <Eye className="size-4" aria-hidden />
          </Button>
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
        <h1 className="text-lg">Staff-Member List</h1>
        <Can module={MODULE} action="ADD">
          <Button asChild variant="success">
            <Link href="/staff-member/add-staff-member">
              <Plus className="size-4" aria-hidden /> Add New Staff-Member
            </Link>
          </Button>
        </Can>
      </div>
      <ServerListTable
        queryKey={STAFF_KEY}
        fetcher={fetchStaffList}
        columns={columns}
        getRowId={(m) => m.id}
        emptyText="No staff member created yet"
        alphabet
        dense
      />
      <StaffDetailDialog member={viewing} onClose={() => setViewing(null)} />
    </>
  );
}
