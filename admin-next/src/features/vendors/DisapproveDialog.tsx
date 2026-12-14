"use client";

import { useQuery } from "@tanstack/react-query";
import { fetchVendorComments, VENDORS_KEY } from "./api";
import { CommentsDialog } from "./CommentsDialog";
import { vendorLabel } from "./vendorLabel";
import type { Vendor } from "./types";

/**
 * Asks before a vendor is disapproved, and shows what the vendor will be told: the comments that were already sent to
 * them (Angular `openDenyMoreInfoModal`). Comments still waiting are not part of the refusal.
 */
export function DisapproveDialog({
  vendor,
  onConfirm,
  onClose,
  busy,
}: {
  vendor: Pick<Vendor, "id" | "first_name" | "last_name" | "email"> | null;
  onConfirm: () => void;
  onClose: () => void;
  busy?: boolean;
}) {
  const comments = useQuery({
    queryKey: [VENDORS_KEY, "comments", vendor?.id],
    queryFn: ({ signal }) => fetchVendorComments(vendor!.id, signal),
    enabled: vendor !== null,
  });
  return (
    <CommentsDialog
      open={vendor !== null}
      title="Deny vendor"
      question={`Do you want to deny ${vendor ? vendorLabel(vendor) : ""}?`}
      intro="The vendor will be sent these comments:"
      emptyText="No comments were sent to this vendor."
      comments={(comments.data ?? []).filter((c) => c.status === "1")}
      loading={comments.isPending}
      confirmText="Yes, Deny!"
      confirmVariant="danger"
      busy={busy}
      onConfirm={onConfirm}
      onClose={onClose}
    />
  );
}
