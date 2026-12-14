"use client";

import { useKeepListValues } from "./skipTranslate";
import { Card, CardBody } from "@/shared/ui/Card";
import { Loader } from "@/shared/ui/Loader";
import { AlphabetFilter } from "./AlphabetFilter";
import { DataTable, type Column } from "./DataTable";
import { Pagination } from "./Pagination";
import { ResultsPerPage } from "./ResultsPerPage";
import { SearchBox } from "./SearchBox";
import { useListParams } from "./useListParams";
import { useServerList, type ListFetcher } from "./useServerList";

/**
 * The one list screen body for every module: search, results per page, optional A-Z filter, the sortable table
 * and the pagination with "Showing x to y of z entries". Page, page size, search, sort and letter live in the URL.
 * A module only supplies where the rows come from and how a row looks:
 *
 *   <ServerListTable queryKey="categories" fetcher={fetchCategories} columns={columns}
 *     getRowId={(c) => c.id} emptyText="No Category created yet" alphabet />
 */
export function ServerListTable<T>({
  queryKey,
  fetcher,
  columns,
  getRowId,
  emptyText,
  alphabet = false,
  bare = false,
  dense = false,
  filterKeys,
  toolbar,
  searchable = true,
}: {
  /** Cache key. Mutations refresh the list by invalidating it. */
  queryKey: string;
  fetcher: ListFetcher<T>;
  columns: Column<T>[];
  getRowId: (row: T) => string | number;
  emptyText?: string;
  /** Show the A to Z filter (the endpoint must support `alphabetic_search`). */
  alphabet?: boolean;
  /** Without the surrounding card, for use inside another container. */
  bare?: boolean;
  /** Less padding between columns, for tables with many columns. */
  dense?: boolean;
  /** Names of the extra filters this page keeps in the URL (must be a stable value, defined outside the component). */
  filterKeys?: readonly string[];
  /** Show the search box (the endpoint must support `keyword`). */
  searchable?: boolean;
  /** The page's own filters, drawn above the search box. */
  toolbar?: (filters: {
    values: Record<string, string>;
    set: (name: string, value: string) => void;
    /** Sets several filters at once (two calls of `set` in a row would keep only the last). */
    setMany: (patch: Record<string, string>) => void;
    clear: () => void;
    /** What the endpoint sent besides the rows (see `legacyListFetcher` `metaKeys`). */
    meta?: Record<string, unknown>;
  }) => React.ReactNode;
}) {
  const { params, setPage, setPerPage, setKeyword, setAlphabet, setFilters, toggleSort } =
    useListParams(undefined, filterKeys);
  const { data, isPending, isFetching } = useServerList(queryKey, params, fetcher);
  const keepValues = useKeepListValues();

  const body = (
    <div className="space-y-4">
      {isPending && <Loader />}
      {alphabet && <AlphabetFilter value={params.alphabet} onChange={setAlphabet} />}
      {toolbar?.({
        values: params.filters ?? {},
        set: (name, value) => setFilters({ [name]: value }),
        setMany: setFilters,
        meta: data?.meta,
        clear: () => setFilters(Object.fromEntries((filterKeys ?? []).map((key) => [key, ""]))),
      })}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {searchable ? <SearchBox value={params.keyword} onCommit={setKeyword} /> : <span />}
        <ResultsPerPage value={params.perPage} onChange={setPerPage} />
      </div>
      <DataTable
        columns={columns}
        rows={data?.records ?? []}
        getRowId={getRowId}
        sort={{ orderBy: params.orderBy, orderTo: params.orderTo }}
        onSort={toggleSort}
        loading={isFetching}
        emptyText={params.keyword ? "No results match your search" : emptyText}
        dense={dense}
        keepValues={keepValues}
      />
      <Pagination
        page={params.page}
        perPage={params.perPage}
        total={data?.total ?? 0}
        onPageChange={setPage}
      />
    </div>
  );
  return bare ? (
    body
  ) : (
    <Card>
      <CardBody>{body}</CardBody>
    </Card>
  );
}
