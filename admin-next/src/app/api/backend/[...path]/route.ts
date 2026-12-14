import { NextResponse } from "next/server";
import { AUTH_ENDPOINTS } from "@/core/api";
import { FORWARDED_HEADERS } from "@/core/auth/backend.server";
import { isSameOrigin } from "@/core/auth/origin.server";
import { clearSessionToken, getSessionToken } from "@/core/auth/session.server";
import { getServerEnv } from "@/core/config/env";

/**
 * Same-origin proxy: browser -> /api/backend/<path> -> backend /<path>.
 * Attaches the Bearer token from the httpOnly cookie, so JavaScript never sees it and no CORS is needed.
 */

/** Endpoints Angular called without a token. Everything else needs the session. */
const UNAUTHENTICATED = new Set<string>([
  AUTH_ENDPOINTS.login,
  AUTH_ENDPOINTS.forgotPassword,
  AUTH_ENDPOINTS.sendEmail,
  AUTH_ENDPOINTS.verifyOtp,
  AUTH_ENDPOINTS.resetPassword,
]);

const FORWARDED_RESPONSE_HEADERS = ["content-type", "content-disposition", "cache-control"];
const UPSTREAM_TIMEOUT_MS = 60_000;

type Ctx = { params: Promise<{ path: string[] }> };

async function handle(request: Request, { params }: Ctx): Promise<Response> {
  if (!isSameOrigin(request)) return NextResponse.json({ message: "Forbidden" }, { status: 403 });

  const segments = (await params).path;
  // Reject traversal and empty segments so the request can only reach paths under the API base.
  if (segments.some((s) => !s || s === "." || s === ".." || s.includes("\\"))) {
    return NextResponse.json({ message: "Bad request" }, { status: 400 });
  }
  const path = segments.map(encodeURIComponent).join("/");
  const authenticated = !UNAUTHENTICATED.has(path);

  const token = authenticated ? await getSessionToken() : null;
  if (authenticated && !token) {
    return NextResponse.json({ message: "Unauthenticated." }, { status: 401 });
  }

  const base = getServerEnv().backendApiUrl.replace(/\/+$/, "");
  const url = `${base}/${path}${new URL(request.url).search}`;

  const headers = new Headers({ Accept: "application/json" });
  for (const name of [...FORWARDED_HEADERS, "content-type"]) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const hasBody = !["GET", "HEAD"].includes(request.method);
  let upstream: Response;
  try {
    upstream = await fetch(url, {
      method: request.method,
      headers,
      body: hasBody ? await request.arrayBuffer() : undefined,
      redirect: "manual",
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    });
  } catch {
    return NextResponse.json({ message: "Backend unavailable." }, { status: 502 });
  }

  const out = new Headers();
  for (const name of FORWARDED_RESPONSE_HEADERS) {
    const value = upstream.headers.get(name);
    if (value) out.set(name, value);
  }
  const res = new NextResponse(upstream.status === 204 ? null : upstream.body, {
    status: upstream.status,
    headers: out,
  });
  // The backend rejected our token: drop the dead cookie so the next navigation goes to login.
  if (upstream.status === 401 && authenticated) await clearSessionToken();
  return res;
}

export { handle as GET, handle as POST, handle as PUT, handle as PATCH, handle as DELETE };
