import { NextResponse } from "next/server";
import { AUTH_ENDPOINTS } from "@/core/api";
import { createBackendClient } from "@/core/auth/backend.server";
import { isSameOrigin } from "@/core/auth/origin.server";
import { clearSessionToken, getSessionToken } from "@/core/auth/session.server";

/** POST /api/auth/logout: revokes the token at the backend (best effort) and always clears the cookie. */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return NextResponse.json({ message: "Forbidden" }, { status: 403 });

  const token = await getSessionToken();
  if (token) {
    await createBackendClient(request.headers, token)
      .get(AUTH_ENDPOINTS.logout)
      .catch(() => undefined); // the cookie is cleared regardless
  }
  await clearSessionToken();
  return NextResponse.json({ status: true });
}
