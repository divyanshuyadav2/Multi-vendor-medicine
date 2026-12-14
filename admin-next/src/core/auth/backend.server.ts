import "server-only";
import { createHttpClient, type HttpClient } from "@/core/api";
import { getServerEnv } from "@/core/config/env";

/** Headers the Laravel API uses to identify the real user (device tracking on login, audit). */
export const FORWARDED_HEADERS = [
  "user-agent",
  "x-forwarded-for",
  "country-id",
  "accept-language",
] as const;

/** Server-to-backend client. Forwards the browser's identity headers, optionally with the token. */
export function createBackendClient(incoming: Headers, token?: string | null): HttpClient {
  return createHttpClient({
    baseUrl: getServerEnv().backendApiUrl,
    requestInterceptors: [
      (ctx) => {
        for (const name of FORWARDED_HEADERS) {
          const value = incoming.get(name);
          if (value) ctx.headers.set(name, value);
        }
        if (token) ctx.headers.set("Authorization", `Bearer ${token}`);
      },
    ],
  });
}
