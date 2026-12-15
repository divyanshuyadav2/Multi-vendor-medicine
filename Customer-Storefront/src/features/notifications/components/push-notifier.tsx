'use client';

import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from '@/features/auth/session-provider';
import type { AppNotification } from '../api';
import { useNotifications } from '../hooks';
import { usePushSettings } from '../push';
import { isInternalPath } from '../links';

const notificationKey = (item: AppNotification) => String(item.id);

/**
 * Shows new, unread notifications as browser notifications while the site is
 * open, when "Push Notifications" is on in Settings. Renders nothing.
 * New items reach the shared list cache through the live socket (or the
 * fallback polling) run by useLiveNotifications in the header bell.
 */
export function PushNotifier() {
  const { session } = useSession();
  const router = useRouter();
  const { enabled } = usePushSettings(session?.userId);
  const { data } = useNotifications();
  /** Notifications already on screen or already shown; null until the first list arrives. */
  const seen = useRef<Set<string> | null>(null);

  useEffect(() => {
    if (!data) return;
    const keys = data.items.map(notificationKey);
    // The first list (and anything that was there before the switch was turned on) is not "new".
    if (!enabled || seen.current === null) {
      seen.current = new Set(keys);
      return;
    }
    for (const item of data.items) {
      const key = notificationKey(item);
      if (seen.current.has(key)) continue;
      seen.current.add(key);
      if (item.is_read) continue;
      try {
        const popup = new Notification(item.store_name || 'Pantheia', {
          body: item.message,
          icon: item.image || '/images/curemedz-icon.png',
          tag: key,
        });
        popup.onclick = () => {
          window.focus();
          if (item.link && isInternalPath(item.link)) router.push(item.link);
          popup.close();
        };
      } catch {
        // Some mobile browsers only allow notifications from a service worker.
      }
    }
  }, [data, enabled, router]);

  return null;
}
