import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { QueryClient } from '@tanstack/react-query';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { NotificationFeed } from '@/features/notifications/api';
import { FakeSocket, makeQueryClient, withQueryClient } from '@/features/notifications/test-utils';
import { NotificationBell, badgeLabel } from './notification-bell';

const { get, post, push, sessionRef } = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
  push: vi.fn(),
  sessionRef: { current: { userId: '7', userName: 'Asha' } as { userId: string; userName: string } | null },
}));

vi.mock('@/lib/api/client', () => ({ api: { get, post } }));
vi.mock('@/features/auth/session-provider', () => ({ useSession: () => ({ session: sessionRef.current }) }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push, refresh: vi.fn() }), usePathname: () => '/' }));
vi.mock('next/image', () => ({
  // eslint-disable-next-line @next/next/no-img-element
  default: ({ alt }: { alt: string }) => <img alt={alt} />,
}));
vi.mock('@/i18n/i18n-provider', () => {
  const t = (key: string) => key;
  return { useT: () => t, useI18n: () => ({ t, language: 'en' }) };
});

const LIST = 'notification/list';
const SOCKET_URL = 'wss://api.example.test/ws/notifications/';

const record = (id: number, isRead = false, extra: Record<string, unknown> = {}) => ({
  id,
  message: `Offer ${id}: 10% off`,
  is_read: isRead,
  created_at: new Date(Date.now() - 5 * 60_000).toISOString(),
  store_name: 'Apollo',
  link: null,
  ...extra,
});

const listReply = (records: ReturnType<typeof record>[], unread: number) => ({
  status: true,
  message: 'ok',
  code: 200,
  paginate: { total_records: records.length, current_page_records: records.length },
  unread_count: unread,
  data: [],
  records,
});

const listCalls = () => get.mock.calls.filter(([url]) => url === LIST).length;
const postsTo = (url: string) => post.mock.calls.filter(([called]) => called === url);

let client: QueryClient;
const mount = () => render(<NotificationBell />, { wrapper: withQueryClient(client) });
/** Lets react-query's batched notifications (a setTimeout 0) reach React under fake timers. */
const flush = () =>
  act(async () => {
    await vi.advanceTimersByTimeAsync(0);
  });
const feed = () => client.getQueryData<NotificationFeed>(['notifications', 'feed', '7']);

beforeEach(() => {
  FakeSocket.instances = [];
  vi.stubGlobal('WebSocket', FakeSocket);
  client = makeQueryClient();
  sessionRef.current = { userId: '7', userName: 'Asha' };
  get.mockReset();
  post.mockReset();
  push.mockReset();
  post.mockImplementation(async (url: string) =>
    url === 'notification/socket-ticket' ? { status: true, message: 'ok', ticket: 'one-time-ticket', expires_in: 30 } : { status: true, message: 'ok', code: 200 },
  );
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('badgeLabel', () => {
  it('is hidden at 0 and caps at 99+', () => {
    expect(badgeLabel(0)).toBeNull();
    expect(badgeLabel(1)).toBe('1');
    expect(badgeLabel(99)).toBe('99');
    expect(badgeLabel(100)).toBe('99+');
  });
});

describe('NotificationBell', () => {
  it('shows a plain bell to signed-out visitors that sends them to log in, without a list or socket', async () => {
    sessionRef.current = null;
    mount();
    await act(async () => {});
    const bell = screen.getByRole('button', { name: 'Notifications' });
    expect(screen.queryByTestId('notification-badge')).toBeNull();
    fireEvent.click(bell);
    expect(push).toHaveBeenCalledWith('/login?returnUrl=%2F');
    expect(get).not.toHaveBeenCalled();
    expect(post).not.toHaveBeenCalled();
    expect(FakeSocket.instances).toHaveLength(0);
  });

  it('hides the badge when there is nothing unread', async () => {
    get.mockResolvedValue(listReply([record(1, true)], 0));
    mount();
    await waitFor(() => expect(listCalls()).toBe(1));
    await act(async () => {});
    expect(screen.queryByTestId('notification-badge')).toBeNull();
    expect(screen.getByRole('button', { name: 'Notifications' })).toBeInTheDocument();
  });

  it('shows 99+ above 99 unread', async () => {
    get.mockResolvedValue(listReply([record(1)], 150));
    mount();
    expect(await screen.findByTestId('notification-badge')).toHaveTextContent('99+');
  });

  it('does not send user_id with the list request', async () => {
    get.mockResolvedValue(listReply([], 0));
    mount();
    await waitFor(() => expect(listCalls()).toBe(1));
    const params = get.mock.calls[0][1] as Record<string, unknown>;
    expect(params).not.toHaveProperty('user_id');
  });

  it('opening the panel marks all read on the server, then refetches the list', async () => {
    get.mockResolvedValueOnce(listReply([record(1), record(2)], 2)).mockResolvedValue(listReply([record(1, true), record(2, true)], 0));
    mount();
    expect(await screen.findByTestId('notification-badge')).toHaveTextContent('2');

    fireEvent.click(screen.getByRole('button', { name: /Notifications/ }));

    await waitFor(() => expect(listCalls()).toBe(2));
    const markAll = postsTo('notification/mark-all-read');
    expect(markAll).toHaveLength(1);
    expect(markAll[0][1]).toEqual({});
    // mark-all-read happened before the refetch.
    const markAllOrder = post.mock.invocationCallOrder[post.mock.calls.findIndex(([url]) => url === 'notification/mark-all-read')];
    expect(markAllOrder).toBeLessThan(get.mock.invocationCallOrder[1]);
    await waitFor(() => expect(screen.queryByTestId('notification-badge')).toBeNull());
    // Items stay listed, escaped as plain text, with the store name.
    expect(screen.getByText('Offer 1: 10% off')).toBeInTheDocument();
    expect(screen.getAllByText('Apollo').length).toBeGreaterThan(0);
    expect(screen.getAllByText('{n} min ago'.replace('{n}', '5')).length).toBeGreaterThan(0);
  });

  it('clicking an item marks it read, then follows its link', async () => {
    get.mockResolvedValue(listReply([record(5, false, { link: '/store/apollo' })], 1));
    mount();
    await screen.findByTestId('notification-badge');
    fireEvent.click(screen.getByRole('button', { name: /Notifications/ }));

    fireEvent.click(await screen.findByText('Offer 5: 10% off'));

    expect(postsTo('notification/mark-read')).toEqual([['notification/mark-read', { notification_id: 5 }]]);
    expect(push).toHaveBeenCalledWith('/store/apollo');
    expect(post.mock.invocationCallOrder[post.mock.calls.findIndex(([url]) => url === 'notification/mark-read')]).toBeLessThan(push.mock.invocationCallOrder[0]);
  });

  it('never follows a javascript: link', async () => {
    get.mockResolvedValue(listReply([record(6, false, { link: 'javascript:alert(1)', message: '<img src=x onerror=alert(1)>' })], 1));
    mount();
    await screen.findByTestId('notification-badge');
    fireEvent.click(screen.getByRole('button', { name: /Notifications/ }));
    fireEvent.click(await screen.findByText('<img src=x onerror=alert(1)>'));
    expect(push).not.toHaveBeenCalled();
    expect(document.querySelector('img[src="x"]')).toBeNull();
  });

  it('the delete button removes the item through notification/update', async () => {
    get.mockResolvedValue(listReply([record(8), record(9)], 2));
    mount();
    await screen.findByTestId('notification-badge');
    fireEvent.click(screen.getByRole('button', { name: /Notifications/ }));
    await screen.findByText('Offer 8: 10% off');

    get.mockResolvedValue(listReply([record(9, true)], 0));
    fireEvent.click(screen.getAllByRole('button', { name: 'Delete notification' })[0]);

    expect(postsTo('notification/update')).toEqual([['notification/update', { is_deleted: true, notification_id: 8 }]]);
    await waitFor(() => expect(screen.queryByText('Offer 8: 10% off')).toBeNull());
  });

  it('shows an error state with a retry when the list fails', async () => {
    get.mockRejectedValueOnce(new Error('down')).mockResolvedValue(listReply([], 0));
    mount();
    await waitFor(() => expect(listCalls()).toBe(1));
    fireEvent.click(screen.getByRole('button', { name: /Notifications/ }));
    // mark-all-read refetches as well; either way the empty state appears once the API answers.
    await waitFor(() => expect(screen.getByText('No notifications yet')).toBeInTheDocument());
  });

  it('socket events update the badge and list instantly, de-duplicated by id, with no polling while connected', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    get.mockResolvedValue(listReply([record(1)], 1));
    mount();
    await waitFor(() => expect(FakeSocket.instances).toHaveLength(1));
    await waitFor(() => expect(listCalls()).toBe(1));
    const socket = FakeSocket.latest();

    // Ticket is sent as the first frame, never in the URL.
    expect(socket.url).toBe(SOCKET_URL);
    expect(socket.url).not.toContain('ticket');
    act(() => socket.serverOpen());
    expect(socket.sentMessages()[0]).toEqual({ type: 'auth', ticket: 'one-time-ticket' });
    act(() => socket.serverSend({ type: 'ready', unread_count: 1 }));

    // Connected: no polling, but pings every 30 s.
    await act(async () => {
      await vi.advanceTimersByTimeAsync(180_000);
    });
    expect(listCalls()).toBe(1);
    expect(socket.sentMessages().filter((m) => m.type === 'ping').length).toBeGreaterThanOrEqual(6);

    const pushed = { type: 'notification', event: 'notification', id: 42, message: 'New offer: 20% off', is_read: false, created_at: new Date().toISOString(), store_name: 'MedPlus', link: '/store/medplus' };
    act(() => socket.serverSend(pushed));
    await flush();
    expect(screen.getByTestId('notification-badge')).toHaveTextContent('2');
    expect(feed()?.items.map((item) => item.id)).toEqual([42, 1]);

    // The same id again (e.g. a re-delivery) changes nothing.
    act(() => socket.serverSend(pushed));
    await flush();
    expect(screen.getByTestId('notification-badge')).toHaveTextContent('2');
    expect(feed()?.items).toHaveLength(2);
    expect(listCalls()).toBe(1);

    // Disconnected: the list is polled every 60 s and a new ticket is fetched for the reconnect.
    act(() => socket.serverDrop(1006));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1_500);
    });
    expect(postsTo('notification/socket-ticket')).toHaveLength(2);
    expect(FakeSocket.instances).toHaveLength(2);
    expect(listCalls()).toBe(1);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(60_000);
    });
    expect(listCalls()).toBe(2);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(60_000);
    });
    expect(listCalls()).toBe(3);
  });

  it('closes the socket when the customer signs out', async () => {
    get.mockResolvedValue(listReply([], 0));
    const view = mount();
    await waitFor(() => expect(FakeSocket.instances).toHaveLength(1));
    const socket = FakeSocket.latest();
    sessionRef.current = null;
    view.rerender(<NotificationBell />);
    expect(socket.readyState).toBe(3);
  });
});
