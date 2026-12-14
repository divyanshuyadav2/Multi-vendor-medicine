import { create } from "zustand";
import type { AlertIcon } from "./SweetAlertDialog";

export interface AlertItem {
  id: number;
  icon: AlertIcon;
  title: string;
  text?: string;
}

interface AlertState {
  /** The pop-ups waiting to be read; the first one is on screen. */
  queue: AlertItem[];
  show: (alert: Omit<AlertItem, "id">) => void;
  /** The one on screen was closed. */
  dismiss: () => void;
}

let next = 1;

/** Where `notify` puts the result pop-ups, so they work from any code, inside React or not. */
export const useAlertStore = create<AlertState>((set) => ({
  queue: [],
  show: (alert) => set((s) => ({ queue: [...s.queue, { ...alert, id: next++ }] })),
  dismiss: () => set((s) => ({ queue: s.queue.slice(1) })),
}));
