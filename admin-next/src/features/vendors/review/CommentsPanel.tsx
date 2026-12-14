"use client";

import { Plus, Save, Send, UserRound } from "lucide-react";
import { useState } from "react";
import { useApiMutation } from "@/shared/hooks/useApiMutation";
import { useConfirm } from "@/shared/confirm/ConfirmProvider";
import { notify } from "@/shared/notify/notifier";
import { Button } from "@/shared/ui/Button";
import { Textarea } from "@/shared/ui/Textarea";
import { addVendorComment, APPLICATION_KEY, setCommentStatus, VENDORS_KEY } from "../api";
import { COMMENT_STATUS } from "../comments";
import type { ReviewComment } from "../types";

/** The comments on one part of the application, a form to add one, and a status the reviewer can move each through. */
export function CommentsPanel({
  vendorId,
  type,
  comments,
  canEdit,
}: {
  vendorId: number;
  type: string;
  comments: ReviewComment[];
  canEdit: boolean;
}) {
  const confirm = useConfirm();
  const [text, setText] = useState("");
  const [chosen, setChosen] = useState<Record<number, string>>({});
  const refresh = [[VENDORS_KEY, APPLICATION_KEY, vendorId]];
  const add = useApiMutation({ run: addVendorComment, refresh, onDone: () => setText("") });
  const save = useApiMutation({ run: setCommentStatus, refresh });

  async function saveStatus(c: ReviewComment) {
    const yes = await confirm({
      title: "Are you sure?",
      text: "Do you want to update the status of this comment?",
      confirmText: "Yes, update it!",
    });
    if (yes) save.mutate({ id: c.id, status: chosen[c.id] ?? c.status });
    else notify.info("Comment status update was cancelled.", "Cancelled");
  }

  return (
    <div>
      {/* a timeline: every comment sits on the line with its author's icon, the plus and the form come last */}
      {comments.length > 0 && (
        <div className="max-h-96 overflow-y-auto pr-1">
          {comments.map((c) => {
            const status = chosen[c.id] ?? c.status;
            const current = COMMENT_STATUS.find((s) => s.value === c.status);
            return (
              <div key={c.id} className="relative pb-5 pl-12">
                <Line />
                <Node>
                  <UserRound className="size-5" />
                </Node>
                <article className="rounded-lg border border-border bg-surface p-4 shadow-card">
                  <p className="text-base font-bold text-heading">
                    {c.commented_by.first_name} {c.commented_by.last_name}
                  </p>
                  <p className="text-xs text-muted">{c.created_at}</p>
                  <p className="mt-3 whitespace-pre-wrap break-words">{c.comment}</p>
                  <p className="mt-3 text-sm font-semibold">
                    Status:{" "}
                    <span className={current?.tone ?? "text-danger"}>
                      {current?.label ?? "Unknown"}
                    </span>
                  </p>
                  {canEdit && (
                    <fieldset className="mt-2 space-y-1">
                      <legend className="sr-only">Status of this comment</legend>
                      {COMMENT_STATUS.map((s) => (
                        <label key={s.value} className="flex items-center gap-2 text-sm">
                          <input
                            type="radio"
                            name={`status-${c.id}`}
                            checked={status === s.value}
                            onChange={() => setChosen((prev) => ({ ...prev, [c.id]: s.value }))}
                          />
                          {s.label}
                        </label>
                      ))}
                      <Button
                        size="sm"
                        className="mt-2 bg-sidebar text-white hover:bg-sidebar/90"
                        disabled={save.isPending}
                        onClick={() => saveStatus(c)}
                      >
                        <Save className="size-3.5" aria-hidden /> Save Status
                      </Button>
                    </fieldset>
                  )}
                </article>
              </div>
            );
          })}
        </div>
      )}
      {comments.length === 0 && !canEdit && <p className="text-muted">No comments yet.</p>}
      {canEdit && (
        <div className="relative pl-12">
          <Line end />
          <Node>
            <Plus className="size-5" />
          </Node>
          <div className="rounded-lg border border-border bg-surface p-4 shadow-card">
            <h3 className="mb-3 text-lg font-bold text-heading">Add a New Comment</h3>
            <Textarea
              aria-label="New comment"
              placeholder="Enter your comment..."
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
            <Button
              className="mt-3 w-full bg-sidebar text-white hover:bg-sidebar/90"
              disabled={add.isPending}
              onClick={() =>
                text.trim()
                  ? add.mutate({ id: vendorId, type, comment: text })
                  : notify.error("Please enter a comment.")
              }
            >
              <Send className="size-4" aria-hidden /> Add Comment
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

/** The line of the timeline in one row; the last row's line stops at its icon. */
function Line({ end = false }: { end?: boolean }) {
  return (
    <span
      aria-hidden
      className={`absolute left-[17px] top-0 w-px bg-border ${end ? "h-4" : "bottom-0"}`}
    />
  );
}

function Node({ children }: { children: React.ReactNode }) {
  return (
    <span
      aria-hidden
      className="absolute left-0 top-4 grid size-9 place-items-center rounded-full bg-secondary text-white"
    >
      {children}
    </span>
  );
}
