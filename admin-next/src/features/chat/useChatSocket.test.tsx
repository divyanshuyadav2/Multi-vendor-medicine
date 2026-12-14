import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useChatSocket } from "./useChatSocket";

const post = vi.hoisted(() => vi.fn());
vi.mock("@/core/auth", () => ({ http: { post } }));

class FakeSocket {
  static all: FakeSocket[] = [];
  readyState = 0;
  sent: string[] = [];
  onopen: (() => void) | null = null;
  onmessage: ((e: { data: string }) => void) | null = null;
  onclose: ((e: { code: number }) => void) | null = null;
  onerror: (() => void) | null = null;
  constructor(public url: string) {
    FakeSocket.all.push(this);
  }
  send(data: string) {
    this.sent.push(data);
  }
  close() {
    this.readyState = 3;
  }
}

function Probe({ enabled }: { enabled: boolean }) {
  useChatSocket(enabled);
  return null;
}
const mount = (enabled: boolean) =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <Probe enabled={enabled} />
    </QueryClientProvider>,
  );

describe("useChatSocket", () => {
  beforeEach(() => {
    FakeSocket.all = [];
    post.mockResolvedValue({ status: true, ticket: "a-one-time-ticket" });
    vi.stubGlobal("WebSocket", FakeSocket);
  });
  afterEach(() => vi.unstubAllGlobals());

  it("does nothing for someone who may not use chat: no ticket asked, no socket opened", async () => {
    mount(false);
    await Promise.resolve();
    expect(post).not.toHaveBeenCalled();
    expect(FakeSocket.all).toHaveLength(0);
  });

  it("asks for a ticket, sends it as the first frame (never in the address), and closes when the screen goes", async () => {
    const view = mount(true);
    await vi.waitFor(() => expect(FakeSocket.all).toHaveLength(1));
    const socket = FakeSocket.all[0]!;
    expect(post).toHaveBeenCalledWith("chat/socket-ticket", {});
    expect(socket.url).not.toContain("ticket");
    socket.onopen?.();
    expect(JSON.parse(socket.sent[0]!)).toEqual({ type: "auth", ticket: "a-one-time-ticket" });
    view.unmount();
    expect(socket.readyState).toBe(3);
  });

  it("does not try again after the server refuses it (4401)", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    mount(true);
    await vi.waitFor(() => expect(FakeSocket.all).toHaveLength(1));
    FakeSocket.all[0]!.onclose?.({ code: 4401 });
    await vi.advanceTimersByTimeAsync(60_000);
    expect(FakeSocket.all).toHaveLength(1);
    vi.useRealTimers();
  });

  it("uses no insecure socket on an https page", async () => {
    vi.stubEnv("NEXT_PUBLIC_CHAT_WS_URL", "ws://api.example.com/ws/chat/");
    vi.stubGlobal("location", {
      ...window.location,
      protocol: "https:",
      hostname: "admin.example.com",
    });
    mount(true);
    await Promise.resolve();
    expect(FakeSocket.all).toHaveLength(0);
    vi.unstubAllEnvs();
  });
});
