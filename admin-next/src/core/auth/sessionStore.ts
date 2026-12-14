"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { SessionUser } from "./types";

interface SessionState {
  /** Profile and permissions from login. Contains NO token (that lives in an httpOnly cookie). */
  user: SessionUser | null;
  setUser: (user: SessionUser) => void;
  /** Port of Angular `changeusercountry`: only applies when the user has a country. */
  setCountryId: (countryId: number) => void;
  clear: () => void;
}

/** Angular kept this in localStorage as USER_DATA. Same key name, minus the token. */
export const useSessionStore = create<SessionState>()(
  persist(
    (set) => ({
      user: null,
      setUser: (user) => set({ user }),
      setCountryId: (countryId) =>
        set((s) => (s.user?.country_id ? { user: { ...s.user, country_id: countryId } } : s)),
      clear: () => set({ user: null }),
    }),
    { name: "THEIA-ADMIN-USER_DATA", storage: createJSONStorage(() => localStorage) },
  ),
);

export const getSessionUser = () => useSessionStore.getState().user;
