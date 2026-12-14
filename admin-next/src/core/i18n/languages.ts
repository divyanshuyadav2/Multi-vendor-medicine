/** The languages of the admin's own text (menus, labels, buttons). Data such as names is shown as it is stored. */
export const LANGUAGES = [
  { code: "en", name: "English", flag: "/images/flags/british.png" },
  { code: "es", name: "Spanish", flag: "/images/flags/spain.jpg" },
] as const;
export type LanguageCode = (typeof LANGUAGES)[number]["code"];

export const DEFAULT_LANGUAGE: LanguageCode = "en";
/** Kept in a cookie so the server draws the right language on the first paint (no flash of English). */
export const LANGUAGE_COOKIE = "admin_language";
const ONE_YEAR = 60 * 60 * 24 * 365;

export function parseLanguage(value: string | null | undefined): LanguageCode {
  return LANGUAGES.find((l) => l.code === value)?.code ?? DEFAULT_LANGUAGE;
}

/** The cookie line for a language (read by the server; not a secret, so it is not HttpOnly). */
export const languageCookie = (code: LanguageCode) =>
  `${LANGUAGE_COOKIE}=${code}; path=/; max-age=${ONE_YEAR}; SameSite=Lax`;
