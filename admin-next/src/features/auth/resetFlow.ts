"use client";

import { create } from "zustand";

/**
 * What the code step hands to the password step. It lives in memory only (never in the address or in storage), so a
 * reload or a copied link cannot reset anything: the person has to ask for a new code.
 */
interface ResetFlow {
  userId: number | null;
  resetToken: string | null;
  set: (userId: number, resetToken: string) => void;
  clear: () => void;
}

export const useResetFlow = create<ResetFlow>((set) => ({
  userId: null,
  resetToken: null,
  set: (userId, resetToken) => set({ userId, resetToken }),
  clear: () => set({ userId: null, resetToken: null }),
}));
