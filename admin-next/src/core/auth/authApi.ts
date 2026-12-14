"use client";

import { createHttpClient, unwrapEnvelope } from "@/core/api";
import { useSessionStore } from "./sessionStore";
import type { SessionUser } from "./types";

const authHttp = createHttpClient({ baseUrl: "/api/auth" });

export interface Credentials {
  email: string;
  password: string;
}

/** Logs in through the Next.js route (sets the httpOnly cookie). Throws ApiError on any failure. */
export async function login(credentials: Credentials): Promise<SessionUser> {
  const res = await authHttp.post<{ status: boolean; message?: string; user: SessionUser }>(
    "login",
    credentials,
  );
  unwrapEnvelope(res);
  useSessionStore.getState().setUser(res.user);
  return res.user;
}

/** Revokes the token, clears the cookie, and wipes the local profile (Angular left USER_DATA behind). */
export async function logout(): Promise<void> {
  try {
    await authHttp.post("logout");
  } finally {
    useSessionStore.getState().clear();
  }
}
