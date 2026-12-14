'use client';

import { useMemo } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { parseListingFilters, patchQuery } from './listing';

/** Listing filters from the URL, plus a way to change them (keeps the scroll position). */
export function useListingParams() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const filters = useMemo(() => parseListingFilters(new URLSearchParams(searchParams)), [searchParams]);

  const hrefWith = (patch: Record<string, string | number | null>) => `${pathname}${patchQuery(new URLSearchParams(searchParams), patch)}`;

  const update = (patch: Record<string, string | number | null>) => router.push(hrefWith(patch), { scroll: false });

  return { filters, update, hrefWith };
}
