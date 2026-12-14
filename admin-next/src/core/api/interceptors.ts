import type { RequestInterceptor, ResponseInterceptor } from "./types";

/** Adds `Authorization: Bearer <token>` unless the request is marked skipAuth. */
export const bearerToken =
  (getToken: () => string | null | undefined): RequestInterceptor =>
  (ctx) => {
    const token = getToken();
    if (!ctx.skipAuth && token) ctx.headers.set("Authorization", `Bearer ${token}`);
  };

/** Adds `country-id` (Angular default: 1) unless the request is marked skipAuth. */
export const countryId =
  (getCountryId: () => number | null | undefined): RequestInterceptor =>
  (ctx) => {
    if (!ctx.skipAuth) ctx.headers.set("country-id", String(getCountryId() ?? 1));
  };

/** Calls `onUnauthorized` on any 401 from an authenticated request (Angular had no global 401 handling). */
export const onUnauthorized =
  (handler: () => void): ResponseInterceptor =>
  ({ status, ctx }) => {
    if (status === 401 && !ctx.skipAuth) handler();
  };
