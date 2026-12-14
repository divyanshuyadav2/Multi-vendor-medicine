import type { QueryClient } from "@tanstack/react-query";
import { CHAT_KEY } from "./api";
import { appendNewer } from "./chatLogic";
import type { ChatMessage, MessagePage } from "./types";

/** What the server pushes over the socket. */
export type LiveEvent =
  | { type: "ready"; unread_count: number }
  | { type: "pong" }
  | {
      type: "message";
      conversation_id: number;
      record: ChatMessage;
      oversight: boolean;
      unread_count: number;
    }
  | {
      type: "seen";
      conversation_id: number;
      by_me: boolean;
      oversight: boolean;
      unread_count: number;
    };

/** Puts one pushed event into what the screens show: the badge, the open conversation, and the lists. */
export function applyLiveEvent(queryClient: QueryClient, event: LiveEvent): void {
  if (event.type === "pong") return;
  queryClient.setQueryData([CHAT_KEY, "unread"], event.unread_count);
  if (event.type === "ready") return;

  if (event.type === "message") {
    // a conversation that is open takes the message at once; one that is not open loads it when it is
    queryClient.setQueryData<MessagePage>([CHAT_KEY, "messages", event.conversation_id], (old) =>
      old ? { ...old, records: appendNewer(old.records, [event.record]) } : old,
    );
  } else if (!event.by_me) {
    // the other person read my messages: they now show "Seen"
    queryClient.setQueryData<MessagePage>([CHAT_KEY, "messages", event.conversation_id], (old) =>
      old
        ? {
            ...old,
            records: old.records.map((m) =>
              m.is_me && !m.read_at ? { ...m, read_at: new Date().toISOString() } : m,
            ),
          }
        : old,
    );
  }
  void queryClient.invalidateQueries({ queryKey: [CHAT_KEY, "contacts"] });
  void queryClient.invalidateQueries({ queryKey: [CHAT_KEY, "inbox"] });
}
