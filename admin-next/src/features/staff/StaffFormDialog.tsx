"use client";

import { Modal } from "@/shared/ui/Modal";
import { StaffForm } from "./StaffForm";

/**
 * The staff form in a window, for pages that need a staff member without leaving (the store form's second step, as in
 * the old admin). `staffId` null is a new member, a number edits that member, `undefined` keeps the window closed.
 */
export function StaffFormDialog({
  staffId,
  onSaved,
  onClose,
}: {
  staffId: number | null | undefined;
  /** The saved member's user id (a new member is ticked in the store's list by the caller). */
  onSaved: (userId: number | undefined, created: boolean) => void;
  onClose: () => void;
}) {
  const open = staffId !== undefined;
  return (
    <Modal
      open={open}
      onOpenChange={(next) => !next && onClose()}
      title={staffId === null ? "Add Staff Member" : "Edit Staff Member"}
      size="wide"
      variant="sheet"
    >
      {open && (
        <StaffForm
          key={staffId ?? "new"}
          staffId={staffId ?? undefined}
          embedded={{ onSaved: (id) => onSaved(id, staffId === null), onCancel: onClose }}
        />
      )}
    </Modal>
  );
}
