'use client';

import { useSearchParams } from 'next/navigation';

/** Query params that should survive hops between auth screens. */
const PRESERVED_KEYS = ['returnUrl', 'lang'] as const;

/**
 * Appends the current `returnUrl` / `lang` params to an auth link
 * (Angular: `queryParamsHandling: 'merge'`).
 */
export function usePreservedQuery() {
  const searchParams = useSearchParams();

  return (path: string, extra?: Record<string, string>) => {
    const query = new URLSearchParams(extra);
    for (const key of PRESERVED_KEYS) {
      const value = searchParams.get(key);
      if (value && !query.has(key)) query.set(key, value);
    }
    const search = query.toString();
    return search ? `${path}?${search}` : path;
  };
}
