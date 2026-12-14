/** Keeps only 0 to 9 (and optionally caps the length). Replaces Angular's keypress-based `NumberOnlyInput`. */
export const digitsOnly = (value: string, maxLength?: number): string => {
  const digits = value.replace(/\D/g, "");
  return maxLength ? digits.slice(0, maxLength) : digits;
};
