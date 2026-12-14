import type { Language } from '../config';

/**
 * Keys are the English source strings, the same scheme ngx-translate used,
 * so the JSON files are copied from the Angular app unchanged.
 */
export type Messages = Record<string, string>;

/**
 * Only the entries `t()` needs: English keys that translate to themselves are
 * dropped, since `t()` falls back to the key. Keeps the English payload tiny.
 */
export function compactMessages(messages: Messages): Messages {
  return Object.fromEntries(Object.entries(messages).filter(([key, value]) => key !== value));
}

/**
 * Loads one language's messages as its own chunk, so pages never ship both
 * files (they were ~120KB of every page's JavaScript).
 */
export async function loadMessages(language: Language): Promise<Messages> {
  const messages = language === 'es' ? await import('./es.json') : await import('./en.json');
  return compactMessages(messages.default);
}
