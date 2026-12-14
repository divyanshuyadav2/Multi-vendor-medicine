import { env } from './env';

/**
 * Cookie names are `${APP_NAME}-${KEY}`, the same scheme the Angular
 * StorageCookieService used.
 */
export const COOKIE_KEYS = {
  token: 'USER',
  userName: 'USERNAME',
  cartToken: 'CARTTOKEN',
  language: 'USER_LANGUAGE',
} as const;

export type CookieKey = (typeof COOKIE_KEYS)[keyof typeof COOKIE_KEYS];

export function cookieName(key: CookieKey) {
  return `${env.appName}-${key}`;
}

/** Days a "keep me signed in" session cookie lives. */
export const SESSION_COOKIE_DAYS = 7;

export const LOCAL_STORAGE_KEYS = {
  /** Guest cart id, merged into the user's cart on login. */
  guestCartId: 'unique_id',
  location: 'location',
} as const;
