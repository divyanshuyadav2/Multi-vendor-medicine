"use client";

import { useQuery } from "@tanstack/react-query";
import { Loader } from "@/shared/ui/Loader";
import { CHAT_KEY, fetchInbox } from "./api";
import { timeLabel } from "./chatLogic";
import { useChatLive } from "./liveStore";
import type { InboxItem } from "./types";

/** The chats between the vendor's staff and the admins, to read (a vendor oversees them but is not one of the two). */
export function StaffChats({ onPick }: { onPick: (item: InboxItem) => void }) {
  const connected = useChatLive((s) => s.connected);
  const inbox = useQuery({
    queryKey: [CHAT_KEY, "inbox"],
    queryFn: ({ signal }) => fetchInbox(signal),
    refetchInterval: connected ? 60_000 : 15_000,
    select: (rows) => rows.filter((r) => r.staff_id !== null && r.admin_id !== null),
  });
  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      {inbox.isPending ? (
        <Loader />
      ) : inbox.isError ? (
        <p role="alert" className="p-4 text-danger">
          The list could not be loaded.{" "}
          <button type="button" className="underline" onClick={() => void inbox.refetch()}>
            Try again
          </button>
        </p>
      ) : inbox.data.length === 0 ? (
        <p className="p-6 text-center text-muted">Your staff have no chats with the admins yet.</p>
      ) : (
        <>
          <p className="border-b border-border bg-surface-muted/60 px-4 py-2 text-xs text-muted">
            You can read these chats. Only the staff member and the admin can write in them.
          </p>
          <ul>
            {inbox.data.map((c) => (
              <li key={c.id}>
                <button
                  type="button"
                  onClick={() => onPick(c)}
                  className="block w-full border-b border-border px-4 py-3 text-left hover:bg-surface-muted focus-visible:bg-surface-muted focus-visible:outline-none"
                >
                  <span className="block truncate font-medium">
                    {c.staff_name ?? "Staff"} <span className="text-muted">↔</span>{" "}
                    {c.admin_name ?? "Admin"}
                  </span>
                  <span className="block truncate text-xs text-muted">
                    {c.subject ? `${c.subject} · ` : ""}
                    {c.last_message_body}
                  </span>
                  {c.last_message_at && (
                    <span className="block text-xs text-muted">{timeLabel(c.last_message_at)}</span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
