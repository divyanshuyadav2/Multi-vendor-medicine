"use client";

import { Eye, Pencil } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Can } from "@/core/auth";
import { type Column } from "@/shared/list/DataTable";
import { ServerListTable } from "@/shared/list/ServerListTable";
import { Avatar } from "@/shared/ui/Avatar";
import { Button } from "@/shared/ui/Button";
import { StatusDot } from "@/shared/ui/StatusDot";
import { CUSTOMERS_KEY, fetchCustomers } from "./api";
import { CustomerDetailDialog } from "./CustomerDetailDialog";
import type { Customer } from "./types";

const MODULE = "User Management";
const fullName = (c: Customer) => `${c.first_name ?? ""} ${c.last_name ?? ""}`.trim();

/** The customer list. (Delete was commented out in the old list, and is not offered; the call exists.) */
export function CustomerListPage() {
  const [viewing, setViewing] = useState<Customer | null>(null);

  const columns: Column<Customer>[] = [
    {
      key: "no",
      header: "S.No",
      sortKey: "srno",
      cell: (_row, index) => index + 1,
      className: "w-12",
    },
    {
      key: "name",
      header: "Name",
      sortKey: "first_name",
      cell: (c) => (
        <span className="inline-flex items-center gap-1.5">
          <Avatar src={c.image_url} className="size-7" />
          {fullName(c)}
        </span>
      ),
    },
    {
      key: "gender",
      header: "Gender",
      sortKey: "gender",
      cell: (c) => c.gender ?? "-",
      className: "capitalize",
    },
    { key: "email", header: "Email", sortKey: "email", cell: (c) => c.email },
    {
      key: "mobile",
      header: "Mobile",
      cell: (c) => (c.mobile ? `${c.calling_code ?? ""} ${c.mobile}`.trim() : "-"),
    },
    {
      key: "status",
      header: "Status",
      sortKey: "status",
      cell: (c) => (
        <span className="inline-flex items-center gap-2">
          <StatusDot status={c.status === 1 ? "active" : "disabled"} />
          {c.status === 1 ? "Active" : "Inactive"}
        </span>
      ),
    },
    {
      key: "created",
      header: "Created on",
      sortKey: "createdon",
      cell: (c) => c.created_at ?? "-",
    },
    {
      key: "actions",
      header: "Action",
      cell: (c) => (
        <div className="flex gap-1.5">
          <Can module={MODULE} action="EDIT">
            <Button
              asChild
              size="sm"
              variant="primary"
              aria-label={`Edit ${fullName(c)}`}
              title="Edit"
            >
              <Link href={`/user-management/user-edit/${c.id}`}>
                <Pencil className="size-4" aria-hidden />
              </Link>
            </Button>
          </Can>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => setViewing(c)}
            aria-label={`View ${fullName(c)}`}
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
      <h1 className="mb-4 text-lg">Patients List</h1>
      <ServerListTable
        queryKey={CUSTOMERS_KEY}
        fetcher={fetchCustomers}
        columns={columns}
        getRowId={(c) => c.id}
        emptyText="No user found"
        alphabet
        dense
      />
      <CustomerDetailDialog customer={viewing} onClose={() => setViewing(null)} />
    </>
  );
}
