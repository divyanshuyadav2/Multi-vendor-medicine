import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

interface TheiansState {
  /** Theians the shopper chose to spend; the checkout page reads this. */
  amount: number;
  setAmount: (amount: number) => void;
}

/** Kept for the tab's lifetime, like Angular's checkoutService.theiansToUse$. */
export const useTheiansStore = create<TheiansState>()(
  persist(
    (set) => ({
      amount: 0,
      setAmount: (amount) => set({ amount: Math.max(0, Math.round(amount * 100) / 100) }),
    }),
    { name: 'pantheia_theians_to_use', storage: createJSONStorage(() => sessionStorage) },
  ),
);
