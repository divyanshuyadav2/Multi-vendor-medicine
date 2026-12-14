"use client";

import { createHttpClient, countryId, onUnauthorized } from "@/core/api";
import { INDIA_COUNTRY_ID } from "@/core/config/country";
import { BROWSER_API_BASE } from "@/core/config/env";
import { LOGIN_PATH } from "./routes";
import { useSessionStore } from "./sessionStore";

/**
 * The client every feature uses in the browser. Calls the same-origin proxy (token is attached
 * server-side), adds `country-id` (always India, the only country Curemedz serves), and sends the user to login when
 * the session is rejected.
 */
export const http = createHttpClient({
  baseUrl: BROWSER_API_BASE,
  requestInterceptors: [countryId(() => INDIA_COUNTRY_ID)],
  responseInterceptors: [
    onUnauthorized(() => {
      useSessionStore.getState().clear();
      window.location.assign(LOGIN_PATH);
    }),
  ],
});
