"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { http } from "@/core/auth";
import { CHAT_KEY } from "./api";
import { applyLiveEvent, type LiveEvent } from "./liveEvents";
import { useChatLive } from "./liveStore";

const PING_MS = 25_000;
const MAX_WAIT_MS = 30_000;

/**
 * Where the socket lives. The admin and the API are on different hosts, so it is set at build time
 * (`NEXT_PUBLIC_CHAT_WS_URL`, e.g. wss://api.pantheia.com/ws/chat/). Without it, development uses the local API; in
 * production the chat then simply keeps polling.
 */
export function socketUrl(): string | null {
  const set = process.env.NEXT_PUBLIC_CHAT_WS_URL;
  // on an https page only a secure socket is used (the ticket and the news must not travel in the clear)
  if (set) return window.location.protocol === "https:" && !set.startsWith("wss://") ? null : set;
  if (process.env.NODE_ENV !== "production")
    return `ws://${window.location.hostname}:8765/ws/chat/`;
  return null;
}

/**
 * Keeps one live socket open while the chat is allowed: asks the API for a one-time ticket (the token itself is in a
 * cookie the page cannot read), shows it to the socket, then applies what the server pushes. It reconnects with growing
 * pauses, and fetches the badge again each time it is back, to catch what was missed. Without the socket everything
 * still works by polling.
 */
export function useChatSocket(enabled: boolean): void {
  const queryClient = useQueryClient();

  useEffect(() => {
    const url = enabled ? socketUrl() : null;
    if (!url || typeof WebSocket === "undefined") return;
    let stopped = false;
    let socket: WebSocket | null = null;
    let retry: ReturnType<typeof setTimeout> | undefined;
    let ping: ReturnType<typeof setInterval> | undefined;
    let wait = 1000;
    const live = useChatLive.getState();

    async function connect() {
      try {
        const res = await http.post<{ status: boolean; ticket?: string }>("chat/socket-ticket", {});
        if (stopped || !res.status || !res.ticket) throw new Error("no ticket");
        const ws = new WebSocket(url!);
        socket = ws;
        ws.onopen = () => ws.send(JSON.stringify({ type: "auth", ticket: res.ticket }));
        ws.onmessage = (e) => {
          let event: LiveEvent;
          try {
            event = JSON.parse(String(e.data)) as LiveEvent;
          } catch {
            return;
          }
          if (event.type === "ready") {
            wait = 1000;
            live.set(true);
            void queryClient.invalidateQueries({ queryKey: [CHAT_KEY] }); // what came while it was down
            ping = setInterval(() => ws.readyState === 1 && ws.send('{"type":"ping"}'), PING_MS);
          }
          applyLiveEvent(queryClient, event);
        };
        ws.onclose = (e) => {
          clearInterval(ping);
          live.set(false);
          // 4401: refused (signed out or no chat permission). Trying again would only be refused again.
          if (!stopped && e.code !== 4401) schedule();
        };
        ws.onerror = () => ws.close();
      } catch {
        live.set(false);
        if (!stopped) schedule();
      }
    }
    function schedule() {
      retry = setTimeout(() => void connect(), wait);
      wait = Math.min(wait * 2, MAX_WAIT_MS);
    }

    void connect();
    return () => {
      stopped = true;
      clearTimeout(retry);
      clearInterval(ping);
      socket?.close();
      live.set(false);
    };
  }, [enabled, queryClient]);
}
