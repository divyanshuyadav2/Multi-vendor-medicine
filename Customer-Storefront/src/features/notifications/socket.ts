import type { AppNotification } from './api';

/** Keep-alive interval; the server answers each ping with a pong. */
export const SOCKET_PING_MS = 30_000;
/** First reconnect pause; it doubles after each failure up to SOCKET_MAX_BACKOFF_MS. */
export const SOCKET_BASE_BACKOFF_MS = 1_000;
export const SOCKET_MAX_BACKOFF_MS = 60_000;
/** Close codes meaning "not allowed" (signed out / ticket refused): trying again would only be refused again. */
/** WebSocket.OPEN, spelled out so the code does not depend on the global constructor. */
const SOCKET_OPEN = 1;
const REFUSED_CODES = new Set([4401, 4403]);

/**
 * The live socket's address: the API's origin with a ws/wss scheme, e.g.
 * https://api.example.com/api/v1/ -> wss://api.example.com/ws/notifications/.
 * Null when the API URL can't be parsed.
 */
export function notificationSocketUrl(apiUrl: string): string | null {
  try {
    const url = new URL(apiUrl);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
    return `${url.protocol === 'https:' ? 'wss:' : 'ws:'}//${url.host}/ws/notifications/`;
  } catch {
    return null;
  }
}

/** Pause before reconnect attempt number `attempt` (0-based): 1 s, 2 s, 4 s ... capped at 60 s. */
export function backoffDelay(attempt: number) {
  return Math.min(SOCKET_BASE_BACKOFF_MS * 2 ** attempt, SOCKET_MAX_BACKOFF_MS);
}

type ServerMessage =
  | { type: 'ready'; unread_count?: number | string | null }
  | { type: 'pong' }
  | ({ type: 'notification'; event?: string } & AppNotification);

export interface NotificationSocketOptions {
  url: string;
  /** Fetches a fresh one-time ticket; called before every (re)connect. */
  getTicket: () => Promise<string>;
  /** The server accepted the ticket. `reconnected` is false the first time. */
  onReady: (unreadCount: number | null, reconnected: boolean) => void;
  onNotification: (item: AppNotification) => void;
  /** True once authenticated ("ready"), false whenever the connection is lost. */
  onStatusChange: (connected: boolean) => void;
}

/**
 * Opens the notification socket: gets a ticket, connects, authenticates with
 * the ticket as the first frame (never in the URL), keeps the connection alive
 * with pings and reconnects with exponential backoff, asking for a new ticket
 * each time. Returns a function that closes it for good.
 */
export function connectNotificationSocket({ url, getTicket, onReady, onNotification, onStatusChange }: NotificationSocketOptions): () => void {
  let stopped = false;
  let socket: WebSocket | null = null;
  let retryTimer: ReturnType<typeof setTimeout> | undefined;
  let pingTimer: ReturnType<typeof setInterval> | undefined;
  let attempt = 0;
  let connected = false;
  let everReady = false;

  const setConnected = (next: boolean) => {
    if (connected === next) return;
    connected = next;
    onStatusChange(next);
  };

  const scheduleReconnect = () => {
    if (stopped) return;
    clearTimeout(retryTimer);
    retryTimer = setTimeout(() => void connect(), backoffDelay(attempt));
    attempt += 1;
  };

  const handleMessage = (ws: WebSocket, raw: unknown) => {
    let message: ServerMessage;
    try {
      message = JSON.parse(String(raw)) as ServerMessage;
    } catch {
      return;
    }
    if (!message || typeof message !== 'object') return;

    if (message.type === 'ready') {
      attempt = 0;
      const reconnected = everReady;
      everReady = true;
      clearInterval(pingTimer);
      pingTimer = setInterval(() => {
        if (ws.readyState === SOCKET_OPEN) ws.send(JSON.stringify({ type: 'ping' }));
      }, SOCKET_PING_MS);
      setConnected(true);
      const count = message.unread_count != null ? Number(message.unread_count) : null;
      onReady(count != null && Number.isFinite(count) ? count : null, reconnected);
    } else if (message.type === 'notification' && message.id != null) {
      onNotification({
        id: Number(message.id),
        message: String(message.message ?? ''),
        is_read: Boolean(message.is_read),
        created_at: String(message.created_at ?? new Date().toISOString()),
        store_name: message.store_name ?? null,
        link: message.link ?? null,
      });
    }
  };

  async function connect() {
    let ticket: string;
    try {
      ticket = await getTicket();
    } catch {
      scheduleReconnect();
      return;
    }
    if (stopped) return;

    let ws: WebSocket;
    try {
      ws = new WebSocket(url);
    } catch {
      scheduleReconnect();
      return;
    }
    socket = ws;
    ws.onopen = () => ws.send(JSON.stringify({ type: 'auth', ticket }));
    ws.onmessage = (event) => handleMessage(ws, event.data);
    ws.onerror = () => ws.close();
    ws.onclose = (event) => {
      if (socket !== ws) return;
      socket = null;
      clearInterval(pingTimer);
      setConnected(false);
      if (!REFUSED_CODES.has(event.code)) scheduleReconnect();
    };
  }

  void connect();

  return () => {
    stopped = true;
    clearTimeout(retryTimer);
    clearInterval(pingTimer);
    const ws = socket;
    socket = null;
    if (ws) {
      ws.onclose = null;
      ws.onmessage = null;
      ws.onerror = null;
      ws.close(1000);
    }
    setConnected(false);
  };
}
