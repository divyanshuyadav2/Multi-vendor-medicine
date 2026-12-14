import { NextResponse } from "next/server";
import { z } from "zod";
import { ApiError, AUTH_ENDPOINTS } from "@/core/api";
import { createBackendClient } from "@/core/auth/backend.server";
import { isSameOrigin } from "@/core/auth/origin.server";
import { setSessionToken } from "@/core/auth/session.server";
import type { BackendLoginResponse } from "@/core/auth/types";

const Credentials = z.object({ email: z.string().min(1), password: z.string().min(1) });

/**
 * POST /api/auth/login: forwards credentials to the backend, keeps the token in an httpOnly cookie,
 * and returns ONLY the profile (no token). Business failures keep the backend's `status:false` shape.
 */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return NextResponse.json({ message: "Forbidden" }, { status: 403 });

  const parsed = Credentials.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ status: false, message: "Email and password are required." });
  }

  try {
    const backend = createBackendClient(request.headers);
    const res = await backend.post<BackendLoginResponse & { success?: boolean; message?: string }>(
      AUTH_ENDPOINTS.login,
      parsed.data,
      { skipAuth: true },
    );
    if (!res.status || !res.access_token) {
      return NextResponse.json({ status: false, message: res.message ?? "Login failed." });
    }
    await setSessionToken(res.access_token);
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { access_token, token_type, expires_at, status, ...user } = res;
    return NextResponse.json({ status: true, user });
  } catch (e) {
    if (e instanceof ApiError) {
      return NextResponse.json(e.body ?? { message: e.message }, { status: e.status || 502 });
    }
    throw e;
  }
}
