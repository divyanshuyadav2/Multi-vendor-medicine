import 'server-only';
import { cookies } from 'next/headers';
import { COOKIE_KEYS, cookieName } from '@/config/storage-keys';
import { toLanguage, type Language } from './config';
import { loadMessages } from './messages';

/** Request-time read: call from inside a <Suspense> boundary. */
export async function getServerLanguage(): Promise<Language> {
  const store = await cookies();
  return toLanguage(store.get(cookieName(COOKIE_KEYS.language))?.value);
}

/** `t` for Server Components. */
export async function getServerT() {
  const messages = await loadMessages(await getServerLanguage());
  return (key: string) => messages[key] ?? key;
}
