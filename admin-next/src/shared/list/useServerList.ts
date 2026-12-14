"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import type { ListParams } from "./listParams";

/** What every list endpoint adapter returns. Each feature maps its own response (they differ per controller). */
export interface ListResult<T> {
  records: T[];
  total: number;
  /** Anything else the endpoint sends with the page (the totals of a report), for the page's toolbar. */
  meta?: Record<string, unknown>;
}

export type ListFetcher<T> = (params: ListParams, signal: AbortSignal) => Promise<ListResult<T>>;

/** Fetches one page. The previous page stays on screen while the next loads, and stale requests are cancelled. */
export function useServerList<T>(key: string, params: ListParams, fetcher: ListFetcher<T>) {
  return useQuery({
    queryKey: [key, params],
    queryFn: ({ signal }) => fetcher(params, signal),
    placeholderData: keepPreviousData,
  });
}
