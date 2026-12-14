import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { RecurringSelection } from './types';

interface RecurringState {
  /** Keyed by product id. */
  selections: Record<number, RecurringSelection>;
  select: (selection: RecurringSelection) => void;
  clear: (productId: number) => void;
  clearAll: () => void;
}

/**
 * Which cart products the shopper is buying on a schedule. Kept for the tab's
 * lifetime (sessionStorage, same key as Angular) and sent with every cart and
 * checkout request; the API doesn't store it until the order is placed.
 */
export const useRecurringStore = create<RecurringState>()(
  persist(
    (set) => ({
      selections: {},
      select: (selection) => set((state) => ({ selections: { ...state.selections, [selection.product_id]: selection } })),
      clear: (productId) =>
        set((state) => {
          const selections = { ...state.selections };
          delete selections[productId];
          return { selections };
        }),
      clearAll: () => set({ selections: {} }),
    }),
    {
      name: 'pantheia_recurring_by_product',
      storage: createJSONStorage(() => sessionStorage),
      partialize: (state) => ({ selections: state.selections }),
    },
  ),
);
