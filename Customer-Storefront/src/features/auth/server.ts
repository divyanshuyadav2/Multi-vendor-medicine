import 'server-only';
import { io } from 'next/cache';
import { cookies } from 'next/headers';
import { COOKIE_KEYS, cookieName } from '@/config/storage-keys';
import { sessionFromCookies, type Session } from './session';

/**
 * Reads the session from request cookies. With Cache Components this is
 * request-time data, so call it from inside a <Suspense> boundary.
 */
export async function getServerSession(): Promise<Session | null> {
  const store = await cookies();
  // The expiry check reads the clock; with runtime prefetching the cookies are
  // available while prerendering, so tell Next.js the time read follows.
  await io();
  return sessionFromCookies(store.get(cookieName(COOKIE_KEYS.token))?.value, store.get(cookieName(COOKIE_KEYS.userName))?.value);
}
