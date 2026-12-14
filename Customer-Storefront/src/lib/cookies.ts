import Cookies from 'js-cookie';
import { cookieName, type CookieKey } from '@/config/storage-keys';

/**
 * Browser-side cookie access with the app-name prefix applied.
 * Server code reads the same names via `cookies()` from `next/headers`.
 */
export const appCookies = {
  get(key: CookieKey): string | undefined {
    return Cookies.get(cookieName(key));
  },

  /** `days` omitted = session cookie (cleared when the browser closes). */
  set(key: CookieKey, value: string, days?: number) {
    Cookies.set(cookieName(key), value, {
      expires: days,
      path: '/',
      sameSite: 'lax',
      secure: window.location.protocol === 'https:',
    });
  },

  remove(...keys: CookieKey[]) {
    for (const key of keys) {
      Cookies.remove(cookieName(key), { path: '/' });
    }
  },
};
