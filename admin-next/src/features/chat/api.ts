import { http } from "@/core/auth";
import type { ChatMessage, Contact, InboxItem, MessagePage } from "./types";

export const CHAT_KEY = "chat";

interface Envelope {
  status: boolean;
  message?: string;
}

/** The people to write to (at most the first hundred) and how many matched in all. */
export async function fetchContacts(
  keyword: string,
  signal?: AbortSignal,
): Promise<{ records: Contact[]; total: number }> {
  const res = await http.get<Envelope & { records?: Contact[]; total?: number }>("chat/contacts", {
    params: keyword ? { keyword } : undefined,
    signal,
  });
  const records = res.records ?? [];
  return { records, total: res.total ?? records.length };
}

/** The conversations the user may read (for a vendor: also the chats their staff have with the admins). */
export async function fetchInbox(signal?: AbortSignal): Promise<InboxItem[]> {
  const res = await http.get<Envelope & { records?: InboxItem[] }>("chat/conversations", {
    signal,
  });
  return res.records ?? [];
}

export async function fetchUnread(signal?: AbortSignal): Promise<number> {
  const res = await http.get<Envelope & { unread_count?: number }>("chat/unread-count", { signal });
  return res.unread_count ?? 0;
}

/** The newest messages, or (with `afterId`) only newer ones, or (with `beforeId`) older ones. Null: not found. */
export async function fetchMessages(
  conversationId: number,
  options: { afterId?: number; beforeId?: number } = {},
  signal?: AbortSignal,
): Promise<MessagePage | null> {
  const res = await http.get<Envelope & Partial<MessagePage>>(
    `chat/conversations/${conversationId}/messages`,
    {
      params: {
        ...(options.afterId ? { after_id: options.afterId } : {}),
        ...(options.beforeId ? { before_id: options.beforeId } : {}),
      },
      signal,
    },
  );
  return res.status && res.conversation && res.records
    ? { conversation: res.conversation, records: res.records, has_more: Boolean(res.has_more) }
    : null;
}

interface Sent extends Envelope {
  conversation_id?: number;
  record: ChatMessage;
}

/** The first message to a person (starts the conversation, or continues the one the two already have). */
export const startConversation = (input: { userId: number; subject: string; message: string }) =>
  http.post<Sent>("chat/conversations/start", {
    user_id: input.userId,
    subject: input.subject,
    message: input.message,
  });

export const sendMessage = (
  conversationId: number,
  input: { message: string; subject?: string; done?: boolean },
) => http.post<Sent>(`chat/conversations/${conversationId}/messages`, input);

export const markSeen = (conversationId: number) =>
  http.post<Envelope>(`chat/conversations/${conversationId}/seen`, {});
