export const STEP_LABELS = ['Agreement', 'Business Details', 'Bank Details', 'Tax Details', 'Representative Verification'] as const;
export const STEP = { agreement: 0, business: 1, bank: 2, tax: 3, verification: 4 } as const;

export interface Progress {
  step: number;
  /** completed[i]: step i is done (unlocks the next header). */
  completed: boolean[];
}

export const isBlank = (value: unknown) => value === '' || value === null || value === undefined;
