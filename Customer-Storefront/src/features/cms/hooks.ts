'use client';

import { useQuery } from '@tanstack/react-query';
import { useSession } from '@/features/auth/session-provider';
import { useI18n } from '@/i18n/i18n-provider';
import { cmsApi } from './api';

export const cmsKeys = {
  all: ['cms'] as const,
  list: (language: string) => [...cmsKeys.all, 'list', language] as const,
};

/** All CMS pages. Only loads for signed-in users (API requirement). */
export function useCmsPages() {
  const { session } = useSession();
  const { language } = useI18n();
  return useQuery({
    queryKey: cmsKeys.list(language),
    queryFn: cmsApi.list,
    enabled: session !== null,
    staleTime: 10 * 60_000,
  });
}
