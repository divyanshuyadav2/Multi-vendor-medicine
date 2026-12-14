import { http } from "@/core/auth";

export const assignVendorRole = (input: { vendorId: number; roleId: number }) =>
  http.post<{ status: boolean; message?: string }>("admin/vendor/updateRole", {
    vendor_id: input.vendorId,
    role_id: input.roleId,
  });
