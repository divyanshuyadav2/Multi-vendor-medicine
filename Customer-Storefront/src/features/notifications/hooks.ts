'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useSession } from '@/features/auth/session-provider';
import { notificationsApi, type NotificationFeed } from './api';

export const notificationKeys = {
  all: ['notifications'] as const,
  feed: (userId: string) => [...notificationKeys.all, 'feed', userId] as const,
};

/** `refetchInterval` keeps the list fresh (used while push notifications are on). */
export function useNotifications({ refetchInterval = false }: { refetchInterval?: number | false } = {}) {
  const { session } = useSession();
  return useQuery({
    queryKey: notificationKeys.feed(session?.userId ?? 'anonymous'),
    queryFn: () => notificationsApi.list(session!.userId),
    enabled: session !== null,
    refetchInterval,
  });
}

/**
 * Marks everything as read locally once the panel has been seen. The API has
 * no "mark read" endpoint yet; Angular behaved the same way.
 */
export function useMarkNotificationsSeen() {
  const { session } = useSession();
  const queryClient = useQueryClient();

  return () => {
    if (!session) return;
    queryClient.setQueryData<NotificationFeed>(notificationKeys.feed(session.userId), (feed) =>
      feed ? { unreadCount: 0, items: feed.items.map((item) => ({ ...item, is_read: true })) } : feed,
    );
  };
}
