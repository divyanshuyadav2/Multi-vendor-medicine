'use client';

import { createContext, use, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { COOKIE_KEYS, SESSION_COOKIE_DAYS } from '@/config/storage-keys';
import { onUnauthorized } from '@/lib/api/client';
import { appCookies } from '@/lib/cookies';
import { sessionFromCookies, type Session } from './session';

interface SessionContextValue {
  session: Session | null;
  isAuthenticated: boolean;
  /** Stores the token cookie. `remember: false` makes it a browser-session cookie. */
  startSession: (input: { token: string; userName: string; remember: boolean }) => Session | null;
  endSession: () => void;
  /** Keeps the header name in sync after a profile edit. */
  setUserName: (userName: string) => void;
}

const SessionContext = createContext<SessionContextValue | null>(null);

function sameSession(a: Session | null, b: Session | null) {
  return a?.userId === b?.userId && a?.userName === b?.userName;
}

export function SessionProvider({
  initialSession,
  children,
}: {
  /** Read from cookies on the server so the first paint is already correct. */
  initialSession: Session | null;
  children: ReactNode;
}) {
  const router = useRouter();
  const [session, setSession] = useState(initialSession);

  // A server re-render (router.refresh) can hand us a newer session.
  const [lastInitial, setLastInitial] = useState(initialSession);
  if (!sameSession(initialSession, lastInitial)) {
    setLastInitial(initialSession);
    setSession(initialSession);
  }

  const startSession = useCallback<SessionContextValue['startSession']>(({ token, userName, remember }) => {
    const days = remember ? SESSION_COOKIE_DAYS : undefined;
    appCookies.set(COOKIE_KEYS.token, token, days);
    appCookies.set(COOKIE_KEYS.userName, userName, days);
    const next = sessionFromCookies(token, userName);
    setSession(next);
    return next;
  }, []);

  const endSession = useCallback(() => {
    appCookies.remove(COOKIE_KEYS.token, COOKIE_KEYS.userName);
    setSession(null);
  }, []);

  const setUserName = useCallback((userName: string) => {
    const token = appCookies.get(COOKIE_KEYS.token);
    if (!token) return;
    appCookies.set(COOKIE_KEYS.userName, userName, SESSION_COOKIE_DAYS);
    setSession((current) => (current ? { ...current, userName } : current));
  }, []);

  // Expired/revoked token: drop it; the proxy then redirects protected pages to /login.
  useEffect(
    () =>
      onUnauthorized(() => {
        endSession();
        router.refresh();
      }),
    [endSession, router],
  );

  const value = useMemo<SessionContextValue>(
    () => ({ session, isAuthenticated: session !== null, startSession, endSession, setUserName }),
    [session, startSession, endSession, setUserName],
  );

  return <SessionContext value={value}>{children}</SessionContext>;
}

export function useSession() {
  const context = use(SessionContext);
  if (!context) {
    throw new Error('useSession must be used inside <SessionProvider>');
  }
  return context;
}
