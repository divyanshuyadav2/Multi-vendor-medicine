import { api } from '@/lib/api/client';
import { ENDPOINTS } from '@/lib/api/endpoints';
import type { ApiResponse } from '@/lib/api/types';

export interface AppNotification {
  id?: number;
  message: string;
  created_at: string;
  is_read: boolean | 0 | 1;
  store_name?: string;
  image?: string | null;
  /** In-app path to open, e.g. a store or product page. */
  link?: string | null;
}

interface NotificationsResponse extends ApiResponse {
  records?: AppNotification[];
  unread_count?: number | string | null;
}

export interface NotificationFeed {
  items: AppNotification[];
  unreadCount: number;
}

export const notificationsApi = {
  list: async (userId: string): Promise<NotificationFeed> => {
    const response = await api.get<NotificationsResponse>(ENDPOINTS.notifications.list, { user_id: userId });
    const items = response.records ?? [];
    const unreadCount = response.unread_count != null ? Number(response.unread_count) : items.filter((n) => !n.is_read).length;
    return { items, unreadCount };
  },
};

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
