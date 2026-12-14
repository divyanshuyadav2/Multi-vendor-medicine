'use client';

import { useState, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import type { Session } from '@/features/auth/session';
import { SessionProvider } from '@/features/auth/session-provider';
import { LocationBootstrap } from '@/features/location/location-bootstrap';
import type { Language } from '@/i18n/config';
import { I18nProvider } from '@/i18n/i18n-provider';
import type { Messages } from '@/i18n/messages';

function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        retry: 1,
        refetchOnWindowFocus: false,
      },
    },
  });
}

export function ClientProviders({
  initialSession,
  initialLanguage,
  initialMessages,
  children,
}: {
  initialSession: Session | null;
  initialLanguage: Language;
  initialMessages: Messages;
  children: ReactNode;
}) {
  const [queryClient] = useState(makeQueryClient);

  return (
    <QueryClientProvider client={queryClient}>
      <I18nProvider initialLanguage={initialLanguage} initialMessages={initialMessages}>
        <SessionProvider initialSession={initialSession}>
          <LocationBootstrap />
          {children}
        </SessionProvider>
      </I18nProvider>
      {process.env.NODE_ENV === 'development' && <ReactQueryDevtools buttonPosition="bottom-left" />}
    </QueryClientProvider>
  );
}
