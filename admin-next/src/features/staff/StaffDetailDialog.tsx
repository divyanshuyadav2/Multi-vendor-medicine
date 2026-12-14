"use client";

import { Avatar } from "@/shared/ui/Avatar";
import { Modal } from "@/shared/ui/Modal";
import { StatusDot } from "@/shared/ui/StatusDot";
import type { StaffMember } from "./types";

/** Read-only details of one staff member (Angular `staff-member-detail-popup`). */
export function StaffDetailDialog({
  member,
  onClose,
}: {
  member: StaffMember | null;
  onClose: () => void;
}) {
  const rows: [string, React.ReactNode][] = member
    ? [
        ["Email", member.email],
        [
          "Phone Number",
          member.mobile ? `${member.calling_code ?? ""} ${member.mobile}`.trim() : null,
        ],
        ["Gender", member.gender],
        ["Date of Birth", member.dob],
        ["Employee Position", member.employee_position_name],
        ["Role", member.role_name],
        ["Affiliated Stores", member.store_name.join(", ")],
        ["Created By", member.created_by_email],
        ["Created On", member.created_at],
      ]
    : [];
  const name = member ? `${member.first_name ?? ""} ${member.last_name ?? ""}`.trim() : "Staff";
  return (
    <Modal
      open={member !== null}
      onOpenChange={(open) => !open && onClose()}
      title={name}
      size="md"
    >
      {member && (
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <Avatar src={member.image_url} className="size-16" />
            <span className="inline-flex items-center gap-2">
              <StatusDot status={member.status === 1 ? "active" : "disabled"} />
              {member.status === 1 ? "Active" : "Inactive"}
            </span>
          </div>
          <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
            {rows
              .filter(([, value]) => value !== null && value !== undefined && value !== "")
              .map(([label, value]) => (
                <div key={label} className="min-w-0">
                  <dt className="text-xs text-muted">{label}</dt>
                  <dd className="break-words">{value}</dd>
                </div>
              ))}
          </dl>
        </div>
      )}
    </Modal>
  );
}
