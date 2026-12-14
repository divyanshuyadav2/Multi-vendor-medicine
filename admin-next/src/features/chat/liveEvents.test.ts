import { QueryClient } from "@tanstack/react-query";
import { describe, expect, it } from "vitest";
import { CHAT_KEY } from "./api";
import { applyLiveEvent } from "./liveEvents";
import type { ChatMessage, MessagePage } from "./types";

const msg = (id: number, over: Partial<ChatMessage> = {}): ChatMessage => ({
  id,
  conversation_id: 5,
  sender_id: 7,
  sender_name: "Harsh",
  sender_user_type: "admin",
  body: "hi",
  subject: "S",
  read_at: null,
  created_at: "2026-12-02 10:00:00",
  is_me: false,
  ...over,
});
const held = (records: ChatMessage[]): MessagePage => ({
  conversation: { id: 5, subject: "S", status: "open", can_write: true },
  records,
  has_more: false,
});

describe("applyLiveEvent", () => {
  it("sets the badge from a pushed message without a refresh", () => {
    const client = new QueryClient();
    applyLiveEvent(client, {
      type: "message",
      conversation_id: 5,
      record: msg(1),
      oversight: false,
      unread_count: 3,
    });
    expect(client.getQueryData([CHAT_KEY, "unread"])).toBe(3);
  });

  it("adds the message to a conversation that is open, once even if it arrives twice", () => {
    const client = new QueryClient();
    client.setQueryData([CHAT_KEY, "messages", 5], held([msg(1)]));
    const event = {
      type: "message" as const,
      conversation_id: 5,
      record: msg(2),
      oversight: false,
      unread_count: 1,
    };
    applyLiveEvent(client, event);
    applyLiveEvent(client, event);
    expect(
      client.getQueryData<MessagePage>([CHAT_KEY, "messages", 5])?.records.map((m) => m.id),
    ).toEqual([1, 2]);
  });

  it("leaves a conversation that is not open alone (it loads when opened)", () => {
    const client = new QueryClient();
    applyLiveEvent(client, {
      type: "message",
      conversation_id: 9,
      record: msg(1),
      oversight: false,
      unread_count: 1,
    });
    expect(client.getQueryData([CHAT_KEY, "messages", 9])).toBeUndefined();
  });

  it("shows Seen on my messages when the other person read them, but not when I did", () => {
    const client = new QueryClient();
    client.setQueryData([CHAT_KEY, "messages", 5], held([msg(1, { is_me: true }), msg(2)]));
    applyLiveEvent(client, {
      type: "seen",
      conversation_id: 5,
      by_me: true,
      oversight: false,
      unread_count: 0,
    });
    expect(
      client.getQueryData<MessagePage>([CHAT_KEY, "messages", 5])?.records[0]?.read_at,
    ).toBeNull();
    applyLiveEvent(client, {
      type: "seen",
      conversation_id: 5,
      by_me: false,
      oversight: false,
      unread_count: 0,
    });
    expect(
      client.getQueryData<MessagePage>([CHAT_KEY, "messages", 5])?.records[0]?.read_at,
    ).not.toBeNull();
    expect(
      client.getQueryData<MessagePage>([CHAT_KEY, "messages", 5])?.records[1]?.read_at,
    ).toBeNull();
  });
});
