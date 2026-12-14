import type { QueryParams } from "@/core/api";

/** Angular `results-per-page` options. */
export const PER_PAGE_OPTIONS = [10, 20, 50, 100, 200, 250] as const;
export const ALPHABET = ["All", ..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"] as const;

export type SortDirection = "asc" | "desc" | "";

/** Everything a list page can vary. It lives in the URL, so lists are shareable and the back button works. */
export interface ListParams {
  /** 1-based. (Angular sent 0 for the first page and 1-based afterwards. The backend treats 0 and 1 alike.) */
  page: number;
  perPage: number;
  keyword: string;
  orderBy: string;
  orderTo: SortDirection;
  alphabet: string;
  /** Extra filters a page adds (a status, a store, a date range), by their URL name. Only on pages that declare them. */
  filters?: Record<string, string>;
}

export const DEFAULT_LIST_PARAMS: ListParams = {
  page: 1,
  perPage: 10,
  keyword: "",
  orderBy: "",
  orderTo: "",
  alphabet: "All",
};

const toInt = (value: string | null, fallback: number) => {
  const n = Number.parseInt(value ?? "", 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
};

type SearchSource = { get(name: string): string | null };

/** Reads list state from the URL. Bad or missing values fall back to the defaults. */
export function parseListParams(
  search: SearchSource,
  defaults: Partial<ListParams> = {},
  filterKeys: readonly string[] = [],
): ListParams {
  const base = { ...DEFAULT_LIST_PARAMS, ...defaults };
  const perPage = toInt(search.get("per_page"), base.perPage);
  const orderTo = search.get("orderto");
  const alphabet = search.get("alphabetic_search");
  return {
    page: toInt(search.get("page"), base.page),
    perPage: (PER_PAGE_OPTIONS as readonly number[]).includes(perPage) ? perPage : base.perPage,
    keyword: search.get("keyword") ?? base.keyword,
    orderBy: search.get("orderby") ?? base.orderBy,
    orderTo: orderTo === "asc" || orderTo === "desc" ? orderTo : base.orderTo,
    alphabet:
      alphabet && (ALPHABET as readonly string[]).includes(alphabet) ? alphabet : base.alphabet,
    ...(filterKeys.length
      ? { filters: Object.fromEntries(filterKeys.map((key) => [key, search.get(key) ?? ""])) }
      : {}),
  };
}

/** Writes list state to a query string, leaving out anything that equals its default. */
export function serializeListParams(
  params: ListParams,
  defaults: Partial<ListParams> = {},
): URLSearchParams {
  const base = { ...DEFAULT_LIST_PARAMS, ...defaults };
  const out = new URLSearchParams();
  if (params.page !== base.page) out.set("page", String(params.page));
  if (params.perPage !== base.perPage) out.set("per_page", String(params.perPage));
  if (params.keyword !== base.keyword) out.set("keyword", params.keyword);
  if (params.orderBy !== base.orderBy) out.set("orderby", params.orderBy);
  if (params.orderTo !== base.orderTo) out.set("orderto", params.orderTo);
  if (params.alphabet !== base.alphabet) out.set("alphabetic_search", params.alphabet);
  for (const [key, value] of Object.entries(params.filters ?? {})) if (value) out.set(key, value);
  return out;
}

/** Angular `AdvancedSortableDirective`: asc, then desc, then unsorted, then asc again. */
export const nextSortDirection = (current: SortDirection): SortDirection =>
  ({ asc: "desc", desc: "", "": "asc" })[current] as SortDirection;

/** The request parameters the Laravel list endpoints expect. `alphabetic_search` only where a page uses it. */
export function toApiParams(params: ListParams, options: { alphabet?: boolean } = {}): QueryParams {
  return {
    orderby: params.orderBy,
    orderto: params.orderTo,
    page: params.page,
    per_page: params.perPage,
    keyword: params.keyword,
    ...(options.alphabet ? { alphabetic_search: params.alphabet } : {}),
    ...Object.fromEntries(Object.entries(params.filters ?? {}).filter(([, value]) => value)),
  };
}

/** "Showing 11 to 20 of 45 entries". Angular computed this by hand in every list template. */
export function describeRange(page: number, perPage: number, total: number) {
  if (total <= 0) return { from: 0, to: 0, total: 0 };
  const from = (page - 1) * perPage + 1;
  return { from, to: Math.min(total, from + perPage - 1), total };
}

export const pageCount = (total: number, perPage: number) =>
  Math.max(1, Math.ceil(total / perPage));

/**
 * Page buttons to show, never more than `maxButtons` (ellipses count), e.g. [1, "…", 9, 10, 11, "…", 20].
 * Three cases: near the start, in the middle, near the end.
 */
export function pageWindow(page: number, count: number, maxButtons = 7): (number | "…")[] {
  const range = (from: number, to: number) =>
    Array.from({ length: to - from + 1 }, (_, i) => from + i);
  if (count <= maxButtons) return range(1, count);

  const edge = maxButtons - 2; // pages shown next to one ellipsis (5 of 7)
  if (page <= edge - 1) return [...range(1, edge), "…", count];
  if (page >= count - edge + 2) return [1, "…", ...range(count - edge + 1, count)];

  const around = Math.floor((maxButtons - 4) / 2); // pages either side of the current one (1 of 7)
  return [1, "…", ...range(page - around, page + around), "…", count];
}
