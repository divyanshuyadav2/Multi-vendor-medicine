"use client";

import { useQuery } from "@tanstack/react-query";
import { MessageSquare } from "lucide-react";
import { useSessionStore } from "@/core/auth";
import { CHAT_KEY, fetchUnread } from "./api";
import { badgeCount, chatAllowed } from "./chatLogic";
import { ChatPanel } from "./ChatPanel";
import { useChatLive, useChatWindow } from "./liveStore";
import { useChatSocket } from "./useChatSocket";

/** The chat icon in the top bar, with the number of unread messages, and the chat window it opens. Hidden for anyone
 * who may not use chat. */
export function ChatButton() {
  const user = useSessionStore((s) => s.user);
  const allowed = chatAllowed(user);
  const { open, setOpen } = useChatWindow();
  const connected = useChatLive((s) => s.connected);
  useChatSocket(allowed);
  const unread = useQuery({
    queryKey: [CHAT_KEY, "unread"],
    queryFn: ({ signal }) => fetchUnread(signal),
    enabled: allowed,
    refetchInterval: connected ? 120_000 : 30_000, // the socket brings the news; this only catches a missed one
  });
  if (!allowed) return null;
  const count = unread.data ?? 0;
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={count > 0 ? `Chat, ${count} unread` : "Chat"}
        title="Chat"
        className="relative inline-flex size-9 items-center justify-center rounded-md text-header-foreground hover:bg-surface-muted"
      >
        <MessageSquare className="size-5" aria-hidden />
        {count > 0 && (
          <span className="absolute -right-0.5 -top-0.5 inline-flex min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-semibold leading-4 text-white">
            {badgeCount(count)}
          </span>
        )}
      </button>
      <ChatPanel open={open} onClose={() => setOpen(false)} />
    </>
  );
}
