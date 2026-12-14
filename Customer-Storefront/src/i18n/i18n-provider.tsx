'use client';

import { createContext, use, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { COOKIE_KEYS } from '@/config/storage-keys';
import { appCookies } from '@/lib/cookies';
import type { Language } from './config';
import { loadMessages, type Messages } from './messages';

type TranslateFn = (key: string) => string;

interface I18nContextValue {
  language: Language;
  t: TranslateFn;
  /** Resolves with the new language's messages once they are loaded and shown. */
  setLanguage: (language: Language) => Promise<Messages>;
}

const I18nContext = createContext<I18nContextValue | null>(null);

/** Language preference lasts a year; it isn't tied to the login session. */
const LANGUAGE_COOKIE_DAYS = 365;

/**
 * `initialMessages` come from the server for the request's language only;
 * another language is fetched when the user switches to it.
 */
export function I18nProvider({ initialLanguage, initialMessages, children }: { initialLanguage: Language; initialMessages: Messages; children: ReactNode }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [{ language, messages }, setState] = useState({ language: initialLanguage, messages: initialMessages });

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const setLanguage = useCallback(
    async (next: Language) => {
      appCookies.set(COOKIE_KEYS.language, next, LANGUAGE_COOKIE_DAYS);
      const nextMessages = await loadMessages(next);
      setState({ language: next, messages: nextMessages });
      // Server Components read the cookie too, so re-render them.
      router.refresh();
      // API replies are language-specific (language_code is read from the cookie per request): reload what is on screen.
      void queryClient.invalidateQueries();
      return nextMessages;
    },
    [router, queryClient],
  );

  const value = useMemo<I18nContextValue>(
    () => ({
      language,
      setLanguage,
      t: (key) => messages[key] ?? key,
    }),
    [language, messages, setLanguage],
  );

  return <I18nContext value={value}>{children}</I18nContext>;
}

export function useI18n() {
  const context = use(I18nContext);
  if (!context) {
    throw new Error('useI18n must be used inside <I18nProvider>');
  }
  return context;
}

/** Shorthand for components that only need `t`. */
export function useT() {
  return useI18n().t;
}
