import { decodeJwt, type JWTPayload } from 'jose';

/**
 * Client-side JWT inspection only (no signature check), mirroring what
 * `@auth0/angular-jwt` did in the Angular app. The API remains the source
 * of truth and rejects bad tokens.
 */
export function readJwt(token: string | null | undefined): JWTPayload | null {
  if (!token) return null;
  try {
    return decodeJwt(token);
  } catch {
    return null;
  }
}

/** Tokens without an `exp` claim are treated as non-expiring. */
export function isJwtExpired(payload: JWTPayload, nowMs: number = Date.now()) {
  return typeof payload.exp === 'number' && payload.exp * 1000 <= nowMs;
}
