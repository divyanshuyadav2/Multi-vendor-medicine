'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { env } from '@/config/env';
import { useSession } from '@/features/auth/session-provider';
import { notificationsApi, prependNotification, type NotificationFeed } from './api';
import { connectNotificationSocket, notificationSocketUrl } from './socket';

export const notificationKeys = {
  all: ['notifications'] as const,
  feed: (userId: string) => [...notificationKeys.all, 'feed', userId] as const,
};

/** How often the list is refreshed while the live socket is down. */
export const NOTIFICATION_POLL_MS = 60_000;

/** The signed-in user's notifications. Only the live hook below polls; other readers share its cache. */
export function useNotifications({ refetchInterval = false }: { refetchInterval?: number | false } = {}) {
  const { session } = useSession();
  return useQuery({
    queryKey: notificationKeys.feed(session?.userId ?? 'anonymous'),
    queryFn: notificationsApi.list,
    enabled: session !== null,
    refetchInterval,
  });
}

/**
 * The notification list kept live: a socket pushes new notifications into the
 * cached list (de-duplicated by id) and, only while that socket is down, the
 * list is polled every minute. Mount it once (the header bell does).
 */
export function useLiveNotifications() {
  const { session } = useSession();
  const queryClient = useQueryClient();
  const [connected, setConnected] = useState(false);
  const userId = session?.userId;

  useEffect(() => {
    if (!userId || typeof WebSocket === 'undefined') return;
    const url = notificationSocketUrl(env.apiUrl);
    if (!url) return;
    const queryKey = notificationKeys.feed(userId);

    return connectNotificationSocket({
      url,
      getTicket: notificationsApi.socketTicket,
      onStatusChange: setConnected,
      onReady: (unreadCount, reconnected) => {
        const feed = queryClient.getQueryData<NotificationFeed>(queryKey);
        // Catch up on what arrived while disconnected, or when the server's count disagrees with ours.
        if (reconnected || (feed && unreadCount !== null && feed.unreadCount !== unreadCount)) {
          void queryClient.invalidateQueries({ queryKey });
        }
      },
      onNotification: (item) => {
        queryClient.setQueryData<NotificationFeed>(queryKey, (feed) => prependNotification(feed, item));
      },
    });
  }, [userId, queryClient]);

  const query = useNotifications({ refetchInterval: connected ? false : NOTIFICATION_POLL_MS });
  return { ...query, connected };
}

function useFeedKey() {
  const { session } = useSession();
  const userId = session?.userId ?? 'anonymous';
  return useMemo(() => notificationKeys.feed(userId), [userId]);
}

/** Marks every notification read on the server, then reloads the list (and so the badge). */
export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient();
  const queryKey = useFeedKey();
  return useCallback(async () => {
    try {
      await notificationsApi.markAllRead();
    } catch {
      // The reload below shows whatever the server has.
    }
    await queryClient.invalidateQueries({ queryKey });
  }, [queryClient, queryKey]);
}

/**
 * Applies `change` to the cached list right away and sends `request` in the
 * same tick (so it is on its way before e.g. a navigation); a failure puts the
 * list back and reloads it.
 */
function useOptimisticFeedAction(change: (feed: NotificationFeed, id: number) => NotificationFeed, request: (id: number) => Promise<unknown>) {
  const queryClient = useQueryClient();
  const queryKey = useFeedKey();
  return useCallback(
    (id: number) => {
      void queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData<NotificationFeed>(queryKey);
      if (previous) queryClient.setQueryData<NotificationFeed>(queryKey, change(previous, id));
      return request(id).catch(() => {
        if (previous) queryClient.setQueryData(queryKey, previous);
        void queryClient.invalidateQueries({ queryKey });
      });
    },
    [queryClient, queryKey, change, request],
  );
}

function markOneRead(feed: NotificationFeed, id: number): NotificationFeed {
  const target = feed.items.find((item) => item.id === id);
  if (!target || target.is_read) return feed;
  return { items: feed.items.map((item) => (item.id === id ? { ...item, is_read: true } : item)), unreadCount: Math.max(0, feed.unreadCount - 1) };
}

function removeOne(feed: NotificationFeed, id: number): NotificationFeed {
  const target = feed.items.find((item) => item.id === id);
  if (!target) return feed;
  return { items: feed.items.filter((item) => item.id !== id), unreadCount: target.is_read ? feed.unreadCount : Math.max(0, feed.unreadCount - 1) };
}

/** Marks one notification read (optimistically). */
export function useMarkNotificationRead() {
  return useOptimisticFeedAction(markOneRead, notificationsApi.markRead);
}

/** Deletes one notification (optimistically). */
export function useDeleteNotification() {
  return useOptimisticFeedAction(removeOne, notificationsApi.remove);
}
