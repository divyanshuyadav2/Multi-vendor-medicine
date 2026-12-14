import "server-only";
import { cookies } from "next/headers";
import { getServerEnv } from "@/core/config/env";
import { decodeJwtExp, isTokenExpired } from "./jwt";

/** Matches the backend: tokens last one week (`addWeeks(1)`). Used only if the token has no `exp`. */
const FALLBACK_LIFETIME_MS = 7 * 24 * 60 * 60 * 1000;

const cookieName = () => `${getServerEnv().cookiePrefix}-USER`;

/** Reads the access token from the httpOnly cookie. Returns null when missing or expired. */
export async function getSessionToken(): Promise<string | null> {
  const token = (await cookies()).get(cookieName())?.value;
  return token && !isTokenExpired(token) ? token : null;
}

/** Stores the token where JavaScript cannot read it. Expiry comes from the token's own `exp`. */
export async function setSessionToken(token: string): Promise<void> {
  const exp = decodeJwtExp(token);
  (await cookies()).set(cookieName(), token, {
    httpOnly: true,
    secure: getServerEnv().secureCookies,
    sameSite: "lax",
    path: "/",
    expires: new Date(exp ? exp * 1000 : Date.now() + FALLBACK_LIFETIME_MS),
  });
}

export async function clearSessionToken(): Promise<void> {
  (await cookies()).delete(cookieName());
}
