import "server-only";

/**
 * CSRF defence in depth (cookie is already SameSite=Lax): state-changing requests must come from
 * our own origin. Requests without an Origin header (curl, server-to-server) are allowed through
 * only for safe methods.
 */
export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!origin) return ["GET", "HEAD", "OPTIONS"].includes(request.method);
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}
