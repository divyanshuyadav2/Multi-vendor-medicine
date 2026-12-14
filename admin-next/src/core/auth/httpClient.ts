"use client";

import { createHttpClient, countryId, onUnauthorized } from "@/core/api";
import { BROWSER_API_BASE } from "@/core/config/env";
import { LOGIN_PATH } from "./routes";
import { getSessionUser, useSessionStore } from "./sessionStore";

/**
 * The client every feature uses in the browser. Calls the same-origin proxy (token is attached
 * server-side), adds `country-id`, and sends the user to login when the session is rejected.
 */
export const http = createHttpClient({
  baseUrl: BROWSER_API_BASE,
  requestInterceptors: [countryId(() => getSessionUser()?.country_id)],
  responseInterceptors: [
    onUnauthorized(() => {
      useSessionStore.getState().clear();
      window.location.assign(LOGIN_PATH);
    }),
  ],
});
