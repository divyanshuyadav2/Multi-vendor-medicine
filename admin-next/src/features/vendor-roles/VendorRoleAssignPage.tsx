"use client";

import { useQuery } from "@tanstack/react-query";
import { Can } from "@/core/auth";
import { type Column } from "@/shared/list/DataTable";
import { ServerListTable } from "@/shared/list/ServerListTable";
import { fetchRoleChoices, ROLE_CHOICES_KEY } from "@/features/roles/api";
import { fetchVendors, VENDORS_KEY } from "@/features/vendors/api";
import { CurrentRole } from "./CurrentRole";
import { RoleAssignCell } from "./RoleAssignCell";
import type { Vendor } from "@/features/vendors/types";

const MODULE = "Role management";

export function VendorRoleAssignPage() {
  const { data: roles = [] } = useQuery({
    queryKey: [ROLE_CHOICES_KEY],
    queryFn: ({ signal }) => fetchRoleChoices(signal),
  });

  const columns: Column<Vendor>[] = [
    { key: "no", header: "S.No", cell: (_row, index) => index + 1, className: "w-10" },
    {
      key: "store",
      className: "w-32 whitespace-normal",
      header: "Store Name",
      sortKey: "store_name",
      cell: (v) => v.store_name || "N/A",
    },
    {
      key: "name",
      className: "w-32 whitespace-normal",
      header: "Retailer Name",
      sortKey: "first_name",
      cell: (v) => `${v.first_name ?? ""} ${v.last_name ?? ""}`.trim(),
    },
    {
      key: "business",
      className: "w-32 whitespace-normal",
      header: "Business Name",
      cell: (v) => v.business_name || "N/A",
    },
    {
      key: "email",
      className: "w-full",
      header: "Email",
      sortKey: "email",
      cell: (v) => <span className="whitespace-nowrap">{v.email}</span>,
    },
    {
      key: "role",
      header: "Current Role",
      cell: (v) => <CurrentRole name={v.role_name} />,
    },
    {
      key: "assign",
      header: "Assign Role",
      cell: (v) => (
        <Can module={MODULE} action="EDIT" fallback={<span className="text-muted">-</span>}>
          <RoleAssignCell vendor={v} roles={roles} />
        </Can>
      ),
    },
  ];

  return (
    <>
      <h1 className="mb-4 text-lg">Retailer Role Assign</h1>
      <ServerListTable
        queryKey={VENDORS_KEY}
        fetcher={fetchVendors}
        columns={columns}
        getRowId={(v) => v.id}
        emptyText="No vendors found"
        dense
      />
    </>
  );
}
