/** From Angular `library/country-calling-codes.ts`. Curemedz operates in India only. */
export const CALLING_CODES = [{ name: "India", dial_code: "+91", code: "IN" }] as const;

export type DialCode = (typeof CALLING_CODES)[number]["dial_code"];
