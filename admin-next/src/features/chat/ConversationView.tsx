"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Send } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useSessionStore } from "@/core/auth";
import { notify } from "@/shared/notify/notifier";
import { Button } from "@/shared/ui/Button";
import { Checkbox } from "@/shared/ui/Checkbox";
import { Input } from "@/shared/ui/Input";
import { Loader } from "@/shared/ui/Loader";
import { Textarea } from "@/shared/ui/Textarea";
import { cn } from "@/shared/utils/cn";
import { useChatLive } from "./liveStore";
import { CHAT_KEY, fetchMessages, markSeen, sendMessage, startConversation } from "./api";
import {
  appendNewer,
  canSend,
  lastSubject,
  prependOlder,
  timeLabel,
  withSubjectBreaks,
} from "./chatLogic";
import type { Contact, MessagePage } from "./types";

const POLL_MS = 5000;
const SLOW_POLL_MS = 60_000; // with the live socket open, a safety net only

/**
 * One conversation: the messages (new ones are fetched every few seconds, only those after the last one held), a box
 * to write in, and a subject that is asked for until the conversation has one (as in the old chat).
 */
export function ConversationView({ contact }: { contact: Contact }) {
  const queryClient = useQueryClient();
  const isPlatform = useSessionStore((s) =>
    ["admin", "sub_admin"].includes(s.user?.user_type ?? ""),
  );
  const connected = useChatLive((s) => s.connected);
  const [conversationId, setConversationId] = useState(contact.conversation_id);
  const [subject, setSubject] = useState("");
  const [text, setText] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const bottom = useRef<HTMLDivElement>(null);
  const key = [CHAT_KEY, "messages", conversationId];

  const page = useQuery({
    queryKey: key,
    enabled: conversationId !== null,
    refetchInterval: connected ? SLOW_POLL_MS : POLL_MS,
    queryFn: async ({ signal }): Promise<MessagePage> => {
      const held = queryClient.getQueryData<MessagePage>(key);
      const lastId = held?.records.at(-1)?.id;
      const fresh = await fetchMessages(conversationId!, lastId ? { afterId: lastId } : {}, signal);
      if (!fresh) throw new Error("This conversation could not be opened.");
      if (!held) return fresh;
      return {
        conversation: fresh.conversation,
        records: appendNewer(held.records, fresh.records),
        has_more: held.has_more,
      };
    },
  });
  const messages = page.data?.records ?? [];
  const info = page.data?.conversation;
  const known = lastSubject(messages);
  const lastId = messages.at(-1)?.id;

  // the newest message comes into view, whoever wrote it
  useEffect(() => {
    bottom.current?.scrollIntoView?.({ block: "end" });
  }, [lastId]);

  // what the other person wrote is marked as read while this is open (and refreshes the badges)
  const unreadKey = messages
    .filter((m) => !m.is_me && m.read_at === null)
    .map((m) => m.id)
    .join(",");
  useEffect(() => {
    if (!unreadKey || !conversationId || !info?.can_write) return;
    void markSeen(conversationId).then(() => {
      queryClient.setQueryData<MessagePage>([CHAT_KEY, "messages", conversationId], (old) =>
        old
          ? {
              ...old,
              records: old.records.map((m) =>
                m.is_me || m.read_at ? m : { ...m, read_at: new Date().toISOString() },
              ),
            }
          : old,
      );
      void queryClient.invalidateQueries({ queryKey: [CHAT_KEY, "unread"] });
      void queryClient.invalidateQueries({ queryKey: [CHAT_KEY, "contacts"] });
    });
  }, [unreadKey, conversationId, info?.can_write, queryClient]);

  async function loadOlder() {
    const first = messages[0];
    if (!first || !conversationId) return;
    setLoadingOlder(true);
    try {
      const older = await fetchMessages(conversationId, { beforeId: first.id });
      if (older) {
        queryClient.setQueryData<MessagePage>(key, (old) =>
          old
            ? {
                ...old,
                records: prependOlder(old.records, older.records),
                has_more: older.has_more,
              }
            : old,
        );
      }
    } catch (error) {
      notify.toast.error(error);
    } finally {
      setLoadingOlder(false);
    }
  }

  async function submit() {
    if (!canSend({ message: text, subject, knownSubject: known, busy })) return;
    setBusy(true);
    try {
      const subjectToSend = subject.trim() || known;
      const res = conversationId
        ? await sendMessage(conversationId, {
            message: text.trim(),
            subject: subject.trim() || undefined,
            done: isPlatform && done ? true : undefined,
          })
        : await startConversation({
            userId: contact.id,
            subject: subjectToSend,
            message: text.trim(),
          });
      if (!res.status) throw new Error(res.message || "The message could not be sent.");
      const id = conversationId ?? res.conversation_id!;
      queryClient.setQueryData<MessagePage>([CHAT_KEY, "messages", id], (old) =>
        old
          ? { ...old, records: appendNewer(old.records, [res.record]) }
          : {
              conversation: {
                id,
                subject: subjectToSend,
                status: "open",
                can_write: true,
              },
              records: [res.record],
              has_more: false,
            },
      );
      setConversationId(id);
      setText("");
      setSubject("");
      setDone(false);
      void queryClient.invalidateQueries({ queryKey: [CHAT_KEY, "contacts"] });
    } catch (error) {
      notify.toast.error(error);
    } finally {
      setBusy(false);
    }
  }

  const rows = withSubjectBreaks(messages);
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto bg-surface-muted/40 p-4">
        {page.isPending && conversationId !== null && <Loader />}
        {page.isError && (
          <p role="alert" className="text-danger">
            {page.error.message}{" "}
            <button type="button" className="underline" onClick={() => void page.refetch()}>
              Try again
            </button>
          </p>
        )}
        {page.data?.has_more && (
          <div className="text-center">
            <Button size="sm" variant="outline" onClick={loadOlder} disabled={loadingOlder}>
              {loadingOlder ? "Loading…" : "Load earlier messages"}
            </Button>
          </div>
        )}
        {conversationId === null && (
          <p className="py-10 text-center text-muted">No conversation yet. Start chatting!</p>
        )}
        {rows.map(({ message: m, showSubject }) => (
          <div key={m.id} className="space-y-2">
            {showSubject && (
              <p className="my-2 text-center text-xs font-semibold uppercase text-muted">
                <span className="rounded-full bg-surface px-3 py-1 shadow-sm">{m.subject}</span>
              </p>
            )}
            <div className={cn("flex", m.is_me ? "justify-end" : "justify-start")}>
              <div
                className={cn(
                  "max-w-[85%] rounded-lg px-3 py-2 shadow-sm",
                  m.is_me ? "bg-primary text-primary-foreground" : "bg-surface text-foreground",
                )}
              >
                {!m.is_me && <p className="text-xs font-semibold text-primary">{m.sender_name}</p>}
                <p className="whitespace-pre-wrap break-words">{m.body}</p>
                <p
                  className={cn(
                    "mt-1 text-right text-[11px]",
                    m.is_me ? "text-primary-foreground/80" : "text-muted",
                  )}
                >
                  {timeLabel(m.created_at)}
                  {m.is_me && m.read_at ? " · Seen" : ""}
                </p>
              </div>
            </div>
          </div>
        ))}
        {info?.status === "done" && (
          <p className="text-center text-xs text-muted">
            Marked as done. A new message reopens it.
          </p>
        )}
        <div ref={bottom} />
      </div>

      {info && !info.can_write ? (
        <p className="border-t border-border bg-surface p-4 text-center text-sm text-muted">
          {info.write_problem ?? "You can only read this conversation."}
        </p>
      ) : (
        <form
          className="space-y-2 border-t border-border bg-surface p-3"
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
        >
          <Input
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            maxLength={255}
            placeholder={known ? "Subject (optional)" : "Subject (required)"}
            aria-label="Subject"
          />
          <Textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                e.preventDefault();
                void submit();
              }
            }}
            rows={3}
            maxLength={5000}
            placeholder="Type your message... (Ctrl+Enter sends)"
            aria-label="Message"
          />
          <div className="flex items-center justify-between gap-2">
            {isPlatform && conversationId !== null ? (
              <Checkbox
                label="Mark as done"
                checked={done}
                onChange={(e) => setDone(e.target.checked)}
              />
            ) : (
              <span />
            )}
            <Button
              type="submit"
              disabled={!canSend({ message: text, subject, knownSubject: known, busy })}
              aria-label="Send message"
            >
              <Send className="size-4" aria-hidden /> Send
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
