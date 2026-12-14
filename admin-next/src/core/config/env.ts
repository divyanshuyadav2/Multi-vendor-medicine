/**
 * Typed environment configuration.
 *
 * The browser never talks to the Laravel/Python API directly. It calls same-origin `/api/backend/*`
 * (a server-side proxy), so the backend URL and the auth token stay on the server.
 */

/** Base URL the browser client uses. Same origin, so no CORS and no token in JS. */
export const BROWSER_API_BASE = "/api/backend";

/** Server-only values. Never import from a client component (enforced by `server-only` in callers). */
export function getServerEnv() {
  const backendApiUrl = process.env.BACKEND_API_URL;
  if (!backendApiUrl) throw new Error("Missing environment variable: BACKEND_API_URL");
  return {
    backendApiUrl: backendApiUrl.trim(),
    cookiePrefix: process.env.SESSION_COOKIE_PREFIX ?? "THEIA-ADMIN",
    secureCookies: process.env.COOKIE_SECURE !== "false" && process.env.NODE_ENV === "production",
  } as const;
}
