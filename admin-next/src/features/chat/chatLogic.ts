import { hasPermission, type SessionUser } from "@/core/auth";
import type { ChatMessage } from "./types";

/** May this user see chat at all? (The server decides too.) Admins and vendors always; sub admins and staff with the Chat permission. */
export function chatAllowed(
  user: Pick<SessionUser, "user_type" | "permissions"> | null | undefined,
): boolean {
  if (!user) return false;
  if (user.user_type === "admin" || user.user_type === "vendor") return true;
  if (user.user_type === "sub_admin" || user.user_type === "staff") {
    return hasPermission(user.permissions, "Chat", "VIEW");
  }
  return false;
}

/** Adds newer messages to the end, ignoring any already there (polling can return a message twice). */
export function appendNewer(list: ChatMessage[], incoming: ChatMessage[]): ChatMessage[] {
  const seen = new Set(list.map((m) => m.id));
  const fresh = incoming.filter((m) => !seen.has(m.id));
  return fresh.length === 0 ? list : [...list, ...fresh].sort((a, b) => a.id - b.id);
}

/** Puts older messages in front. */
export function prependOlder(list: ChatMessage[], older: ChatMessage[]): ChatMessage[] {
  const seen = new Set(list.map((m) => m.id));
  return [...older.filter((m) => !seen.has(m.id)), ...list].sort((a, b) => a.id - b.id);
}

/** Each message, and whether its subject starts a new heading (the subject changed since the one before). */
export function withSubjectBreaks(
  messages: ChatMessage[],
): { message: ChatMessage; showSubject: boolean }[] {
  return messages.map((message, i) => ({
    message,
    showSubject: Boolean(message.subject) && message.subject !== messages[i - 1]?.subject,
  }));
}

/** The subject the conversation is about now: the latest message that has one. */
export function lastSubject(messages: ChatMessage[]): string {
  for (let i = messages.length - 1; i >= 0; i--) {
    const subject = messages[i].subject?.trim();
    if (subject) return subject;
  }
  return "";
}

/** A message can be sent when it has text, and a subject if the conversation has none yet (as in the old chat). */
export function canSend(input: {
  message: string;
  subject: string;
  knownSubject: string;
  busy: boolean;
}): boolean {
  if (input.busy || input.message.trim() === "") return false;
  return input.subject.trim() !== "" || input.knownSubject !== "";
}

/** The server's `YYYY-MM-DD HH:mm:ss` (UTC) as a date. */
export function toDate(stamp: string | null): Date | null {
  if (!stamp) return null;
  const date = new Date(`${stamp.replace(" ", "T")}Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** `10:42` for today, `Dec 1, 10:42` for another day. */
export function timeLabel(stamp: string | null, now: Date = new Date()): string {
  const date = toDate(stamp);
  if (!date) return "";
  const time = date.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  if (date.toDateString() === now.toDateString()) return time;
  return `${date.toLocaleDateString("en-US", { month: "short", day: "numeric" })}, ${time}`;
}

/** The number on a badge: `9+` once it is too long to read. */
export const badgeCount = (n: number) => (n > 9 ? "9+" : String(n));
