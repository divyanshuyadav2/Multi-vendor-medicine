"use client";

import {
  Building2,
  Check,
  FileSearch,
  MailQuestion,
  MoreHorizontal,
  Receipt,
  ShieldCheck,
  X,
} from "lucide-react";
import Link from "next/link";
import { Can } from "@/core/auth";
import { type Column } from "@/shared/list/DataTable";
import { ServerListTable } from "@/shared/list/ServerListTable";
import { Loader } from "@/shared/ui/Loader";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui/DropdownMenu";
import { StatusDot, type Status } from "@/shared/ui/StatusDot";
import { fetchVendors, VENDORS_KEY } from "./api";
import { useVendorActions } from "./useVendorActions";
import { vendorLabel } from "./vendorLabel";
import type { Vendor, VendorStatus } from "./types";

const MODULE = "User Management";
const fullName = (v: Vendor) => `${v.first_name ?? ""} ${v.last_name ?? ""}`.trim();

/** How each status looks: pending is yellow, approved green, and a denied or inactive vendor red. */
const STATUS: Record<VendorStatus, { tone: Status; label: string }> = {
  0: { tone: "disabled", label: "Inactive" },
  1: { tone: "draft", label: "Pending" },
  2: { tone: "active", label: "Approved" },
  3: { tone: "disabled", label: "Denied" },
};

export function VendorsListPage() {
  const actions = useVendorActions();

  const columns: Column<Vendor>[] = [
    { key: "no", header: "S.No", cell: (_row, index) => index + 1, className: "w-12" },
    {
      key: "store",
      header: "Store Name",
      sortKey: "store_name",
      cell: (v) => v.store_name || "N/A",
    },
    { key: "name", header: "User Name", sortKey: "first_name", cell: fullName },
    {
      key: "business",
      header: "Business Name",
      sortKey: "business_name",
      cell: (v) => v.business_name || "N/A",
    },
    { key: "email", header: "Email", sortKey: "email", cell: (v) => v.email },
    {
      key: "status",
      header: "Status",
      sortKey: "status",
      cell: (v) => (
        <span className="inline-flex items-center gap-2">
          <StatusDot status={STATUS[v.status].tone} />
          {STATUS[v.status].label}
        </span>
      ),
    },
    {
      key: "actions",
      header: "Action",
      cell: (v) => (
        <DropdownMenu>
          <DropdownMenuTrigger
            aria-label={`Actions for ${vendorLabel(v)}`}
            className="grid size-8 place-items-center rounded-md outline-none hover:bg-surface-muted"
          >
            <MoreHorizontal className="size-5" aria-hidden />
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuItem asChild>
              <Link href={`/user-management/vendor-details/${v.id}`}>
                <FileSearch className="size-4" aria-hidden /> View Details
              </Link>
            </DropdownMenuItem>
            <Can module={MODULE} action="EDIT">
              {v.status !== 2 && (
                <DropdownMenuItem onSelect={() => actions.approve(v)}>
                  <Check className="size-4 text-success" aria-hidden /> Approve
                </DropdownMenuItem>
              )}
              {v.status !== 3 && (
                <DropdownMenuItem onSelect={() => actions.disapprove(v)}>
                  <X className="size-4 text-danger" aria-hidden /> Deny
                </DropdownMenuItem>
              )}
              {v.status === 1 && (
                <DropdownMenuItem onSelect={() => actions.askMore(v)}>
                  <MailQuestion className="size-4 text-primary" aria-hidden /> Request More Info
                </DropdownMenuItem>
              )}
            </Can>
            <DropdownMenuItem asChild>
              <Link href={`/store/owner-store-list/${v.id}`}>
                <Building2 className="size-4" aria-hidden /> Stores
              </Link>
            </DropdownMenuItem>
            <Can module="Subscriptions" action="VIEW">
              <DropdownMenuItem asChild>
                <Link href={`/payment-history?user_id=${v.id}`}>
                  <Receipt className="size-4" aria-hidden /> Payment History
                </Link>
              </DropdownMenuItem>
            </Can>
            <Can module="Role management" action="EDIT">
              <DropdownMenuItem asChild>
                <Link href="/role-management/vendor-role-assign">
                  <ShieldCheck className="size-4" aria-hidden /> Assign Role
                </Link>
              </DropdownMenuItem>
            </Can>
          </DropdownMenuContent>
        </DropdownMenu>
      ),
    },
  ];

  return (
    <>
      {actions.busy && <Loader />}
      <h1 className="mb-4 text-lg">Retailers List</h1>
      <ServerListTable
        queryKey={VENDORS_KEY}
        fetcher={fetchVendors}
        columns={columns}
        getRowId={(v) => v.id}
        emptyText="No vendors found"
        alphabet
        dense
      />
      {actions.dialog}
    </>
  );
}
