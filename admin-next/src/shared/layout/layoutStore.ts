"use client";

import { create } from "zustand";

interface LayoutState {
  /** Desktop: icon-only sidebar. */
  collapsed: boolean;
  /** Mobile: sidebar drawer open. */
  mobileOpen: boolean;
  toggleCollapsed: () => void;
  setMobileOpen: (open: boolean) => void;
}

export const useLayoutStore = create<LayoutState>((set) => ({
  collapsed: false,
  mobileOpen: false,
  toggleCollapsed: () => set((s) => ({ collapsed: !s.collapsed })),
  setMobileOpen: (mobileOpen) => set({ mobileOpen }),
}));
