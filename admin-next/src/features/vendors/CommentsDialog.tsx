"use client";

import { Button, type ButtonProps } from "@/shared/ui/Button";
import { Loader } from "@/shared/ui/Loader";
import { Modal } from "@/shared/ui/Modal";
import { groupBySection } from "./comments";
import { SECTION_NAMES, type VendorComment } from "./types";

/** Asks before an action on a vendor and lists the comments it will send, under the part of the application each is about. */
export function CommentsDialog({
  open,
  title,
  question,
  intro,
  emptyText,
  comments,
  loading,
  confirmText,
  confirmVariant,
  busy,
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  question: string;
  intro: string;
  emptyText: string;
  comments: Pick<VendorComment, "type" | "comment">[];
  loading?: boolean;
  confirmText: string;
  confirmVariant: ButtonProps["variant"];
  busy?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const groups = groupBySection(comments);
  return (
    <Modal
      open={open}
      onOpenChange={(next) => !next && onClose()}
      title={title}
      description={question}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button variant={confirmVariant} disabled={busy || loading} onClick={onConfirm}>
            {confirmText}
          </Button>
        </>
      }
    >
      {loading ? (
        <Loader />
      ) : groups.length === 0 ? (
        <p className="text-muted">{emptyText}</p>
      ) : (
        <div className="space-y-3">
          <p className="text-sm text-muted">{intro}</p>
          {groups.map(([type, items]) => (
            <section key={type}>
              <h3 className="font-semibold">{SECTION_NAMES[type]}</h3>
              <ul className="list-disc space-y-1 pl-5">
                {items.map((c, i) => (
                  <li key={i}>{c.comment}</li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </Modal>
  );
}
