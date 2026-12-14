"use client";

import { useSyncExternalStore } from "react";
import { useSessionStore } from "@/core/auth";

/**
 * The profile lives in localStorage, so it is unavailable during server rendering. Components that
 * depend on it render a skeleton until this returns true (avoids hydration mismatches).
 */
export function useSessionReady(): boolean {
  return useSyncExternalStore(
    (onChange) => useSessionStore.persist.onFinishHydration(onChange),
    () => useSessionStore.persist.hasHydrated(),
    () => false,
  );
}
