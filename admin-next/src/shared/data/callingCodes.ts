/** From Angular `library/country-calling-codes.ts`. Pantheia operates in India and Panama. */
export const CALLING_CODES = [
  { name: "India", dial_code: "+91", code: "IN" },
  { name: "Panama", dial_code: "+507", code: "PA" },
] as const;

export type DialCode = (typeof CALLING_CODES)[number]["dial_code"];
