import { describe, expect, it } from "vitest";
import {
  appendNewer,
  badgeCount,
  canSend,
  chatAllowed,
  lastSubject,
  prependOlder,
  timeLabel,
  toDate,
  withSubjectBreaks,
} from "./chatLogic";
import type { ChatMessage } from "./types";

const msg = (id: number, over: Partial<ChatMessage> = {}): ChatMessage => ({
  id,
  conversation_id: 1,
  sender_id: 2,
  sender_name: "Ann",
  sender_user_type: "vendor",
  body: `m${id}`,
  subject: null,
  read_at: null,
  created_at: "2026-12-02 10:30:00",
  is_me: false,
  ...over,
});

describe("chat logic", () => {
  it("lets admins and vendors in, and sub admins and staff only with the Chat permission", () => {
    const chat = [{ name: "Chat", permission: [{ name: "VIEW", is_checked: true }] }];
    expect(chatAllowed({ user_type: "admin", permissions: [] })).toBe(true);
    expect(chatAllowed({ user_type: "vendor", permissions: [] })).toBe(true);
    expect(chatAllowed({ user_type: "staff", permissions: [] })).toBe(false);
    expect(chatAllowed({ user_type: "staff", permissions: chat })).toBe(true);
    expect(chatAllowed({ user_type: "sub_admin", permissions: chat })).toBe(true);
    expect(chatAllowed({ user_type: "user", permissions: chat })).toBe(false);
    expect(chatAllowed(null)).toBe(false);
  });

  it("adds new messages once, in order, and older ones in front", () => {
    const list = [msg(3), msg(4)];
    expect(appendNewer(list, [msg(4), msg(5)]).map((m) => m.id)).toEqual([3, 4, 5]);
    expect(appendNewer(list, [msg(4)])).toBe(list); // nothing new: the same list, so nothing re-renders
    expect(prependOlder(list, [msg(1), msg(2), msg(3)]).map((m) => m.id)).toEqual([1, 2, 3, 4]);
  });

  it("shows a subject heading only where the subject changes", () => {
    const rows = withSubjectBreaks([
      msg(1, { subject: "Order" }),
      msg(2, { subject: "Order" }),
      msg(3, { subject: "Payment" }),
      msg(4, { subject: null }),
    ]);
    expect(rows.map((r) => r.showSubject)).toEqual([true, false, true, false]);
  });

  it("knows the subject in use, and asks for one only when there is none", () => {
    expect(lastSubject([msg(1, { subject: "A" }), msg(2), msg(3, { subject: " B " })])).toBe("B");
    expect(lastSubject([msg(1)])).toBe("");
    const base = { message: "hi", subject: "", knownSubject: "", busy: false };
    expect(canSend(base)).toBe(false); // a first message needs a subject
    expect(canSend({ ...base, subject: "Help" })).toBe(true);
    expect(canSend({ ...base, knownSubject: "Order" })).toBe(true); // the earlier subject is reused
    expect(canSend({ ...base, message: "  ", subject: "Help" })).toBe(false);
    expect(canSend({ ...base, subject: "Help", busy: true })).toBe(false);
  });

  it("reads the server's UTC time and writes today's as a time and other days with a date", () => {
    expect(toDate("2026-12-02 10:30:00")?.toISOString()).toBe("2026-12-02T10:30:00.000Z");
    expect(toDate(null)).toBeNull();
    expect(toDate("nonsense")).toBeNull();
    const noon = new Date("2026-12-02T12:00:00Z");
    expect(timeLabel("2026-12-02 10:30:00", noon)).toMatch(/^\d{2}:\d{2}$/);
    expect(timeLabel("2026-11-20 10:30:00", noon)).toMatch(/^Nov \d+, \d{2}:\d{2}$/);
    expect(timeLabel(null)).toBe("");
  });

  it("caps the number on a badge", () => {
    expect(badgeCount(3)).toBe("3");
    expect(badgeCount(10)).toBe("9+");
  });
});
