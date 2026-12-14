/**
 * Reads `exp` from a JWT WITHOUT verifying the signature. This is only for deciding "is it worth
 * sending this token" (redirect early). The backend remains the authority and verifies every request.
 */
export function decodeJwtExp(token: string): number | null {
  const payload = token.split(".")[1];
  if (!payload) return null;
  try {
    const json = atob(payload.replace(/-/g, "+").replace(/_/g, "/"));
    const { exp } = JSON.parse(json) as { exp?: unknown };
    return typeof exp === "number" ? exp : null;
  } catch {
    return null;
  }
}

/** Expired when `exp` is in the past. A token without a readable exp is treated as valid (backend decides). */
export function isTokenExpired(token: string, nowMs: number = Date.now()): boolean {
  const exp = decodeJwtExp(token);
  return exp !== null && exp * 1000 <= nowMs;
}
