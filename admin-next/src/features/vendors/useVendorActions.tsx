"use client";

import { useState } from "react";
import { useConfirm } from "@/shared/confirm/ConfirmProvider";
import { useApiMutation } from "@/shared/hooks/useApiMutation";
import { requestMoreInfo, setVendorStatus, VENDORS_KEY } from "./api";
import { DisapproveDialog } from "./DisapproveDialog";
import type { Vendor } from "./types";
import { vendorLabel } from "./vendorLabel";

type Person = Pick<Vendor, "id" | "first_name" | "last_name" | "email">;

/**
 * Approve, disapprove and request more information, for the vendor list and the application review page alike.
 * Approving asks first; disapproving shows the comments the vendor will be sent (`dialog` must be rendered).
 */
export function useVendorActions({ onDecided }: { onDecided?: () => void } = {}) {
  const confirm = useConfirm();
  const [denying, setDenying] = useState<Person | null>(null);
  const decide = useApiMutation({
    run: setVendorStatus,
    refresh: [[VENDORS_KEY]],
    onDone: () => {
      setDenying(null);
      onDecided?.();
    },
  });
  const more = useApiMutation({ run: requestMoreInfo, refresh: [[VENDORS_KEY]] });

  return {
    busy: decide.isPending || more.isPending,
    requestMore: more.mutate,
    disapprove: setDenying,
    async approve(v: Person) {
      const yes = await confirm({
        title: "Are you sure?",
        text: `Do you want to approve ${vendorLabel(v)}? They will be told by email.`,
        confirmText: "Yes, Approve!",
        tone: "success",
      });
      if (yes) decide.mutate({ id: v.id, status: 2 });
    },
    async askMore(v: Person) {
      const yes = await confirm({
        title: "Request more information",
        text: `Email ${vendorLabel(v)} the comments that are waiting and a link to correct the application?`,
        confirmText: "Send",
      });
      if (yes) more.mutate(v.id);
    },
    dialog: (
      <DisapproveDialog
        vendor={denying}
        busy={decide.isPending}
        onConfirm={() => denying && decide.mutate({ id: denying.id, status: 3 })}
        onClose={() => setDenying(null)}
      />
    ),
  };
}
