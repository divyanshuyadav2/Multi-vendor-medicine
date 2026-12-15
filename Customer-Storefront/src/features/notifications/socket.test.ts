import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { backoffDelay, connectNotificationSocket, notificationSocketUrl } from './socket';
import { prependNotification } from './api';
import { FakeSocket } from './test-utils';

describe('notificationSocketUrl', () => {
  it('uses the API origin with a ws/wss scheme', () => {
    expect(notificationSocketUrl('https://api.example.com/api/v1/')).toBe('wss://api.example.com/ws/notifications/');
    expect(notificationSocketUrl('http://localhost:8000/api/v1/')).toBe('ws://localhost:8000/ws/notifications/');
    expect(notificationSocketUrl('not a url')).toBeNull();
  });
});

describe('backoffDelay', () => {
  it('doubles from 1 s and caps at 60 s', () => {
    expect([0, 1, 2, 3, 4, 5, 6, 10].map(backoffDelay)).toEqual([1_000, 2_000, 4_000, 8_000, 16_000, 32_000, 60_000, 60_000]);
  });
});

describe('prependNotification', () => {
  const item = (id: number, isRead = false) => ({ id, message: `m${id}`, is_read: isRead, created_at: '2026-12-15T10:00:00Z' });

  it('prepends unknown ids and bumps the unread count', () => {
    expect(prependNotification({ items: [item(1)], unreadCount: 1 }, item(2))).toEqual({ items: [item(2), item(1)], unreadCount: 2 });
  });

  it('ignores ids already in the list', () => {
    const feed = { items: [item(1)], unreadCount: 1 };
    expect(prependNotification(feed, item(1))).toBe(feed);
  });
});

describe('connectNotificationSocket', () => {
  let getTicket: ReturnType<typeof vi.fn<() => Promise<string>>>;
  const handlers = () => ({ onReady: vi.fn(), onNotification: vi.fn(), onStatusChange: vi.fn() });

  beforeEach(() => {
    vi.useFakeTimers();
    FakeSocket.instances = [];
    vi.stubGlobal('WebSocket', FakeSocket);
    let n = 0;
    getTicket = vi.fn(async () => `ticket-${++n}`);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('reconnects with exponential backoff and a new ticket each time', async () => {
    const h = handlers();
    const stop = connectNotificationSocket({ url: 'wss://x/ws/notifications/', getTicket, ...h });
    await vi.advanceTimersByTimeAsync(0);
    expect(FakeSocket.instances).toHaveLength(1);

    FakeSocket.latest().serverDrop();
    await vi.advanceTimersByTimeAsync(999);
    expect(FakeSocket.instances).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(FakeSocket.instances).toHaveLength(2);

    FakeSocket.latest().serverDrop();
    await vi.advanceTimersByTimeAsync(1_999);
    expect(FakeSocket.instances).toHaveLength(2);
    await vi.advanceTimersByTimeAsync(1);
    expect(FakeSocket.instances).toHaveLength(3);

    const socket = FakeSocket.latest();
    socket.serverOpen();
    expect(socket.sentMessages()[0]).toEqual({ type: 'auth', ticket: 'ticket-3' });
    expect(getTicket).toHaveBeenCalledTimes(3);

    socket.serverSend({ type: 'ready', unread_count: 4 });
    expect(h.onStatusChange).toHaveBeenLastCalledWith(true);
    expect(h.onReady).toHaveBeenCalledWith(4, false);
    stop();
    expect(socket.readyState).toBe(3);
    expect(h.onStatusChange).toHaveBeenLastCalledWith(false);
  });

  it('caps the backoff at 60 s and retries when the ticket request fails', async () => {
    getTicket.mockRejectedValue(new Error('offline'));
    const stop = connectNotificationSocket({ url: 'wss://x/ws/notifications/', getTicket, ...handlers() });
    // 1+2+4+8+16+32 s, then 60 s pauses.
    await vi.advanceTimersByTimeAsync(63_000);
    expect(getTicket).toHaveBeenCalledTimes(7);
    await vi.advanceTimersByTimeAsync(59_999);
    expect(getTicket).toHaveBeenCalledTimes(7);
    await vi.advanceTimersByTimeAsync(1);
    expect(getTicket).toHaveBeenCalledTimes(8);
    stop();
    await vi.advanceTimersByTimeAsync(300_000);
    expect(getTicket).toHaveBeenCalledTimes(8);
    expect(FakeSocket.instances).toHaveLength(0);
  });

  it('reports a later ready as a reconnect and resets the backoff', async () => {
    const h = handlers();
    const stop = connectNotificationSocket({ url: 'wss://x/ws/notifications/', getTicket, ...h });
    await vi.advanceTimersByTimeAsync(0);
    FakeSocket.latest().serverSend({ type: 'ready', unread_count: 0 });
    FakeSocket.latest().serverDrop();
    await vi.advanceTimersByTimeAsync(1_000);
    FakeSocket.latest().serverSend({ type: 'ready', unread_count: 2 });
    expect(h.onReady).toHaveBeenLastCalledWith(2, true);
    stop();
  });

  it('pings every 30 s once ready and passes notifications on', async () => {
    const h = handlers();
    const stop = connectNotificationSocket({ url: 'wss://x/ws/notifications/', getTicket, ...h });
    await vi.advanceTimersByTimeAsync(0);
    const socket = FakeSocket.latest();
    socket.serverOpen();
    socket.serverSend({ type: 'ready', unread_count: 0 });
    await vi.advanceTimersByTimeAsync(60_000);
    expect(socket.sentMessages().filter((m) => m.type === 'ping')).toHaveLength(2);
    socket.serverSend({ type: 'pong' });
    socket.serverSend({ type: 'notification', event: 'notification', id: 3, message: 'Hi: there', is_read: false, created_at: '2026-12-15T10:00:00Z', store_name: null, link: null });
    expect(h.onNotification).toHaveBeenCalledWith({ id: 3, message: 'Hi: there', is_read: false, created_at: '2026-12-15T10:00:00Z', store_name: null, link: null });
    socket.onmessage?.({ data: 'not json' });
    expect(h.onNotification).toHaveBeenCalledTimes(1);
    stop();
  });

  it('stops retrying when the server refuses the ticket (4401)', async () => {
    const stop = connectNotificationSocket({ url: 'wss://x/ws/notifications/', getTicket, ...handlers() });
    await vi.advanceTimersByTimeAsync(0);
    FakeSocket.latest().serverDrop(4401);
    await vi.advanceTimersByTimeAsync(300_000);
    expect(FakeSocket.instances).toHaveLength(1);
    stop();
  });
});
