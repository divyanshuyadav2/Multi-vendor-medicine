"use client";

import { useEffect } from "react";
import { http, useSessionStore } from "@/core/auth";
import type { ModulePermission } from "@/core/auth/types";

interface MeAnswer {
  status: boolean;
  records?: { user_type: string; role: number | null; permissions: ModulePermission[] };
}

const EVERY_MS = 5 * 60_000;

/**
 * The permissions in the browser are a copy from login, and a copy can be edited in the developer tools. Ask the
 * server what the role allows now, on opening the panel, when the tab is shown again, and every few minutes, and
 * overwrite the copy: an edited copy is put right at once, and a role the admin changed takes effect without a new
 * login. (The server does not trust this copy anyway: it checks every page and every call itself.)
 */
export function useServerPermissions(ready: boolean) {
  const setUser = useSessionStore((s) => s.setUser);

  useEffect(() => {
    if (!ready) return;
    let stopped = false;
    const refresh = async () => {
      const user = useSessionStore.getState().user;
      if (!user) return;
      try {
        const answer = await http.get<MeAnswer>("me");
        const now = answer.records;
        if (stopped || !answer.status || !now) return;
        if (
          JSON.stringify([user.user_type, user.role, user.permissions]) !==
          JSON.stringify([now.user_type, now.role, now.permissions])
        ) {
          setUser({
            ...user,
            user_type: now.user_type,
            role: now.role,
            permissions: now.permissions,
          });
        }
      } catch {
        /* offline or the session ended (the client already handles a 401): keep what is shown */
      }
    };
    void refresh();
    const timer = setInterval(refresh, EVERY_MS);
    const onShow = () => document.visibilityState === "visible" && void refresh();
    document.addEventListener("visibilitychange", onShow);
    return () => {
      stopped = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onShow);
    };
  }, [ready, setUser]);
}
