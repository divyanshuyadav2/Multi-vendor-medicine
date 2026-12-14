'use client';

import { useSyncExternalStore } from 'react';

/**
 * "Push Notifications" preference (Settings > Notifications). The API has no
 * setting for it, so it is kept in this browser, per user. When it is on and
 * the browser allows notifications, new Pantheia notifications pop up as
 * system notifications while the site is open (see PushNotifier).
 */
const storageKey = (userId: string) => `push_notifications:${userId}`;
const CHANGE_EVENT = 'push-notifications-change';

export type PushPermission = NotificationPermission | 'unsupported';

const supported = () => typeof window !== 'undefined' && 'Notification' in window;

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener('storage', onChange);
  // Permission changes made in the browser's site settings show up when the tab regains focus.
  window.addEventListener('focus', onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener('storage', onChange);
    window.removeEventListener('focus', onChange);
  };
}

function readPreference(userId: string | undefined) {
  if (!userId) return false;
  try {
    return window.localStorage.getItem(storageKey(userId)) === '1';
  } catch {
    return false;
  }
}

export function getPushPermission(): PushPermission {
  return supported() ? Notification.permission : 'unsupported';
}

/** The saved preference and the browser's permission; both are false / "default" on the server. */
export function usePushSettings(userId: string | undefined) {
  const wanted = useSyncExternalStore(
    subscribe,
    () => readPreference(userId),
    () => false,
  );
  const permission = useSyncExternalStore<PushPermission>(subscribe, getPushPermission, () => 'default');
  return { wanted, permission, enabled: wanted && permission === 'granted' };
}

export function savePushPreference(userId: string, on: boolean) {
  try {
    if (on) window.localStorage.setItem(storageKey(userId), '1');
    else window.localStorage.removeItem(storageKey(userId));
  } catch {
    // Private mode / storage blocked: the switch just won't be remembered.
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

/** Asks the browser for permission (only shows the prompt when it hasn't been answered yet). */
export async function requestPushPermission(): Promise<PushPermission> {
  if (!supported()) return 'unsupported';
  if (Notification.permission !== 'default') return Notification.permission;
  const result = await Notification.requestPermission();
  window.dispatchEvent(new Event(CHANGE_EVENT));
  return result;
}
