import type { QueryParams } from "@/core/api";
import { http } from "@/core/auth";
import type { ListFetcher } from "./useServerList";
import { toApiParams } from "./listParams";

/** The list response every Laravel/Django list endpoint returns. */
interface LegacyListResponse<T> {
  status: boolean;
  message?: string;
  records?: T[];
  paginate?: { total_records: number }[];
}

/**
 * Turns the old list protocol into the list kit's `{ records, total }`: sends page, per_page, keyword, orderby and
 * orderto, and reads `records` and `paginate[0].total_records`. Every list page used to repeat this by hand.
 *
 *   const fetchAttributes = legacyListFetcher<Attribute>("product/attribute/list");
 */
export function legacyListFetcher<T>(
  endpoint: string,
  options: {
    alphabet?: boolean;
    /** Fixed extra parameters, e.g. the attribute whose values are listed. */ extra?: QueryParams;
    /** The answer key that holds the rows, when it is not `records` (the role list uses `Roles`). */
    recordsKey?: string;
    /** Keys of the answer to pass on with the page (a report's summary), as `meta`. */
    metaKeys?: string[];
  } = {},
): ListFetcher<T> {
  return async (params, signal) => {
    const res = await http.get<LegacyListResponse<T> & Record<string, unknown>>(endpoint, {
      params: { ...toApiParams(params, options), ...options.extra },
      signal,
    });
    const rows = (options.recordsKey ? res[options.recordsKey] : res.records) as T[] | undefined;
    return {
      records: rows ?? [],
      total: res.paginate?.[0]?.total_records ?? 0,
      ...(options.metaKeys
        ? { meta: Object.fromEntries(options.metaKeys.map((key) => [key, res[key]])) }
        : {}),
    };
  };
}
