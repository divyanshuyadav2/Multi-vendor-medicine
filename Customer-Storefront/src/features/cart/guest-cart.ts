import { COOKIE_KEYS, LOCAL_STORAGE_KEYS } from '@/config/storage-keys';
import { appCookies } from '@/lib/cookies';

const CART_TOKEN_COOKIE_DAYS = 365;

function randomId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  // crypto.randomUUID needs a secure context (e.g. http://<lan-ip> in dev doesn't have one).
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

/**
 * Anonymous cart id used before sign-in (Angular: AuthService.gettokenforcart
 * + localStorage `unique_id`). Browser only.
 */
export function getGuestCartId(): string {
  const stored = localStorage.getItem(LOCAL_STORAGE_KEYS.guestCartId);
  if (stored) return stored;

  let token = appCookies.get(COOKIE_KEYS.cartToken);
  if (!token) {
    token = randomId();
    appCookies.set(COOKIE_KEYS.cartToken, token, CART_TOKEN_COOKIE_DAYS);
  }
  localStorage.setItem(LOCAL_STORAGE_KEYS.guestCartId, token);
  return token;
}

/** After login the guest cart has been merged into the user's cart. */
export function clearGuestCartId() {
  localStorage.removeItem(LOCAL_STORAGE_KEYS.guestCartId);
}
