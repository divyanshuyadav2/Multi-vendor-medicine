import { isJwtExpired, readJwt } from '@/lib/jwt';

/**
 * What the UI knows about the signed-in user. The raw token stays in its
 * cookie and is only read by the API client.
 */
export interface Session {
  /** JWT `sub`, the API's user id. */
  userId: string;
  /** Display name, e.g. "Jane Doe". */
  userName: string;
}

/** Builds a session from cookie values, or `null` if the token is missing, malformed or expired. */
export function sessionFromCookies(token: string | undefined, userName: string | undefined): Session | null {
  const payload = readJwt(token);
  if (!payload || isJwtExpired(payload) || payload.sub === undefined) {
    return null;
  }
  return { userId: String(payload.sub), userName: userName ?? '' };
}
