"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo } from "react";
import {
  nextSortDirection,
  parseListParams,
  serializeListParams,
  type ListParams,
} from "./listParams";

const NO_FILTERS: readonly string[] = [];

/**
 * List state (page, page size, search, sort, letter) kept in the URL. Changing a filter, the sort or the
 * page size returns to page 1, as in Angular. `defaults` are per page (e.g. a different page size) and
 * must be a stable value (define it outside the component).
 */
export function useListParams(
  defaults?: Partial<ListParams>,
  filterKeys: readonly string[] = NO_FILTERS,
) {
  const search = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const params = useMemo(
    () => parseListParams(search, defaults, filterKeys),
    [search, defaults, filterKeys],
  );

  const update = useCallback(
    (patch: Partial<ListParams>, options: { keepPage?: boolean } = {}) => {
      const next = { ...params, ...patch, ...(options.keepPage ? {} : { page: patch.page ?? 1 }) };
      const query = serializeListParams(next, defaults).toString();
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    },
    [params, defaults, router, pathname],
  );

  return {
    params,
    setPage: useCallback((page: number) => update({ page }, { keepPage: true }), [update]),
    setPerPage: useCallback((perPage: number) => update({ perPage }), [update]),
    setKeyword: useCallback((keyword: string) => update({ keyword }), [update]),
    /** Sets (or, with an empty value, clears) some of the page's extra filters at once. */
    setFilters: useCallback(
      (patch: Record<string, string>) => update({ filters: { ...params.filters, ...patch } }),
      [params.filters, update],
    ),
    setAlphabet: useCallback((alphabet: string) => update({ alphabet }), [update]),
    /** Click on a sortable header: asc, then desc, then unsorted. A different column starts at asc. */
    toggleSort: useCallback(
      (column: string) => {
        const direction = params.orderBy === column ? nextSortDirection(params.orderTo) : "asc";
        update({ orderBy: direction ? column : "", orderTo: direction });
      },
      [params.orderBy, params.orderTo, update],
    ),
  };
}
