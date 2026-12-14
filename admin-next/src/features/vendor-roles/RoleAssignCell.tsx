"use client";

import { Check } from "lucide-react";
import { useState } from "react";
import { useApiMutation } from "@/shared/hooks/useApiMutation";
import { Button } from "@/shared/ui/Button";
import { Combobox, type ComboboxOption } from "@/shared/ui/Combobox";
import { VENDORS_KEY } from "@/features/vendors/api";
import { assignVendorRole } from "./api";
import type { Vendor } from "@/features/vendors/types";

/** The searchable role box and Assign button of one vendor row. The choice is local to the row until it is saved. */
export function RoleAssignCell({ vendor, roles }: { vendor: Vendor; roles: ComboboxOption[] }) {
  const [roleId, setRoleId] = useState("");
  const assign = useApiMutation({
    run: assignVendorRole,
    refresh: [[VENDORS_KEY]],
    successMessage: "Role assigned successfully",
    onDone: () => setRoleId(""),
  });
  const name = `${vendor.first_name ?? ""} ${vendor.last_name ?? ""}`.trim() || vendor.email;
  return (
    <div className="flex items-center gap-1.5 whitespace-nowrap">
      <Combobox
        aria-label={`Role for ${name}`}
        options={roles}
        value={roleId}
        onChange={setRoleId}
        placeholder="Select"
        searchPlaceholder="Search role..."
        emptyText="No role found"
        className="h-9 w-24"
      />
      <Button
        size="sm"
        className="px-2.5"
        variant="success"
        disabled={!roleId || assign.isPending}
        onClick={() => assign.mutate({ vendorId: vendor.id, roleId: Number(roleId) })}
        aria-label={`Assign role to ${name}`}
        title="Assign"
      >
        <Check className="size-4" aria-hidden />
      </Button>
    </div>
  );
}
