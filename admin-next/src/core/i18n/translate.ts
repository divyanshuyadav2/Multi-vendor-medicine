import type { LanguageCode } from "./languages";
import { ES } from "./messages.es";

const CATALOGS: Partial<Record<LanguageCode, Record<string, string>>> = { es: ES };

export type TParams = Record<string, string | number>;

/**
 * The text in a language. The English text is the key, so a screen is written in plain English and a missing
 * translation simply stays English (never a blank or a raw key). `{name}` marks a value to put in.
 */
export function translate(lang: LanguageCode, text: string, params?: TParams): string {
  const found = CATALOGS[lang]?.[text] ?? CATALOGS[lang]?.[text.trim()] ?? text;
  return params
    ? found.replace(/\{(\w+)\}/g, (m, k) => (k in params ? String(params[k]) : m))
    : found;
}

let active: LanguageCode = "en";
/** Set by the provider: the language that code outside a component (a toast) translates into. */
export const setActiveLanguage = (lang: LanguageCode) => {
  active = lang;
};
export const tNow = (text: string, params?: TParams) => translate(active, text, params);
