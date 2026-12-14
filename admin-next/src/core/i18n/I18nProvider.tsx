"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { DEFAULT_LANGUAGE, languageCookie, type LanguageCode } from "./languages";
import { setActiveLanguage, translate, type TParams } from "./translate";

interface I18n {
  lang: LanguageCode;
  setLanguage: (code: LanguageCode) => void;
}

// outside the provider (a unit test, a story) the text simply stays English
const Context = createContext<I18n>({ lang: DEFAULT_LANGUAGE, setLanguage: () => {} });

/**
 * The page language. It starts from the cookie the server read, and changing it redraws the screen at once: no
 * reload and no outside script, so every label changes together.
 */
export function I18nProvider({
  initial,
  children,
}: {
  initial: LanguageCode;
  children: React.ReactNode;
}) {
  const [lang, setLang] = useState(initial);
  setActiveLanguage(lang); // for code that is not a component (a toast); the same value every time, so harmless
  const setLanguage = useCallback((code: LanguageCode) => {
    document.cookie = languageCookie(code);
    document.documentElement.lang = code;
    setLang(code);
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  const value = useMemo(() => ({ lang, setLanguage }), [lang, setLanguage]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export const useLanguage = () => useContext(Context);

/** `const t = useT(); t("Role List")` */
export function useT() {
  const { lang } = useContext(Context);
  return useCallback((text: string, params?: TParams) => translate(lang, text, params), [lang]);
}

/** Text that comes in as a value (a column header, a message): translated when it is plain text, else left alone. */
export function useTranslateNode() {
  const t = useT();
  return useCallback((node: React.ReactNode) => (typeof node === "string" ? t(node) : node), [t]);
}
