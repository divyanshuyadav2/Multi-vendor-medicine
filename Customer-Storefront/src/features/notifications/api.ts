import { api } from '@/lib/api/client';
import { ENDPOINTS } from '@/lib/api/endpoints';
import type { ApiResponse } from '@/lib/api/types';

export interface AppNotification {
  id: number;
  /** "<title>: <text>", plain text (rendered as React text, never as HTML). */
  message: string;
  /** ISO 8601, UTC. */
  created_at: string;
  is_read: boolean | 0 | 1;
  store_name?: string | null;
  image?: string | null;
  /** Where the notification leads, e.g. a store or product page. */
  link?: string | null;
}

interface NotificationsResponse extends ApiResponse {
  records?: AppNotification[];
  unread_count?: number | string | null;
}

interface SocketTicketResponse extends ApiResponse {
  ticket?: string;
  expires_in?: number;
}

export interface NotificationFeed {
  items: AppNotification[];
  unreadCount: number;
}

/** How many notifications the panel shows. */
export const NOTIFICATION_PAGE_SIZE = 30;

export const notificationsApi = {
  /** The signed-in user's notifications (the API reads the user from the token). */
  list: async (): Promise<NotificationFeed> => {
    const response = await api.get<NotificationsResponse>(ENDPOINTS.notifications.list, { limit: NOTIFICATION_PAGE_SIZE, page: 1 });
    const items = response.records ?? [];
    const unreadCount = response.unread_count != null ? Number(response.unread_count) : items.filter((n) => !n.is_read).length;
    return { items, unreadCount: Number.isFinite(unreadCount) ? unreadCount : 0 };
  },

  markRead: (notificationId: number) => api.post(ENDPOINTS.notifications.markRead, { notification_id: notificationId }),

  markAllRead: () => api.post(ENDPOINTS.notifications.markAllRead, {}),

  remove: (notificationId: number) => api.post(ENDPOINTS.notifications.update, { is_deleted: true, notification_id: notificationId }),

  /** A short-lived, one-time ticket for the live socket, so the token never goes in a URL. */
  socketTicket: async (): Promise<string> => {
    const response = await api.post<SocketTicketResponse>(ENDPOINTS.notifications.socketTicket, {});
    if (!response.ticket) throw new Error('No socket ticket');
    return response.ticket;
  },
};

/**
 * Adds a notification pushed by the socket to the top of a feed. Already-known
 * ids are ignored, so a push that races with a list refresh is counted once.
 */
export function prependNotification(feed: NotificationFeed | undefined, item: AppNotification): NotificationFeed {
  if (!feed) return { items: [item], unreadCount: item.is_read ? 0 : 1 };
  if (feed.items.some((existing) => existing.id === item.id)) return feed;
  return { items: [item, ...feed.items], unreadCount: feed.unreadCount + (item.is_read ? 0 : 1) };
}

export type NotificationGroupLabel = 'Today' | 'This week' | 'Earlier';

/** Buckets notifications into Today / This week / Earlier, dropping empty groups. */
export function groupNotifications(items: AppNotification[], now = new Date()) {
  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);
  const today = startOfToday.getTime();
  const weekAgo = today - 6 * 24 * 60 * 60 * 1000;

  const groups: Record<NotificationGroupLabel, AppNotification[]> = { Today: [], 'This week': [], Earlier: [] };
  for (const item of items) {
    const time = new Date(item.created_at).getTime();
    if (time >= today) groups.Today.push(item);
    else if (time >= weekAgo) groups['This week'].push(item);
    else groups.Earlier.push(item);
  }

  return (Object.keys(groups) as NotificationGroupLabel[]).map((label) => ({ label, items: groups[label] })).filter((group) => group.items.length > 0);
}
