import { env } from '@/config/env';
import type { ProductSummary } from '@/features/products/types';
import type { Language } from '@/i18n/config';

/**
 * Minimal Algolia REST client for product search (search-only key).
 *
 * Facets are "disjunctive" like InstantSearch's refinement lists: picking a
 * brand still shows the other brands' counts. That takes one extra query per
 * refined facet, sent in the same multi-query request.
 */

export const FACETS = ['category_name', 'brand', 'store_name'] as const;
export type Facet = (typeof FACETS)[number];

/** Same page size as Angular (InstantSearch hitsPerPage). */
export const HITS_PER_PAGE = 50;

export interface SearchHit {
  objectID: string;
  product_id: number;
  slug: string;
  product_name: string;
  featured_image_name: string | null;
  images?: string[];
  price: number;
  special_price?: number | null;
  store_name?: string;
  brand?: string;
  average_rating?: number;
  currency_symbol?: string;
}

export interface SearchRequest {
  query: string;
  language: Language;
  page: number;
  /** Top-level category name from the header select. */
  department?: string;
  refinements: Partial<Record<Facet, string[]>>;
  minPrice?: number;
  maxPrice?: number;
  minRating?: number;
}

export interface SearchResult {
  hits: SearchHit[];
  total: number;
  totalPages: number;
  facets: Record<Facet, { value: string; count: number }[]>;
  priceStats?: { min: number; max: number };
}

interface AlgoliaResponse {
  hits?: SearchHit[];
  nbHits?: number;
  nbPages?: number;
  facets?: Record<string, Record<string, number>>;
  facets_stats?: Record<string, { min: number; max: number }>;
  message?: string;
}

export function isSearchConfigured() {
  return Boolean(env.algoliaAppId && env.algoliaSearchKey);
}

function indexName(language: Language) {
  return `products_index_${language}`;
}

function facetFilters(request: SearchRequest, skip?: Facet) {
  const filters: string[][] = [];
  if (request.department) filters.push([`hierarchicalCategories.lvl0:${request.department}`]);
  for (const facet of FACETS) {
    const values = request.refinements[facet];
    if (facet !== skip && values?.length) filters.push(values.map((value) => `${facet}:${value}`));
  }
  return filters;
}

function numericFilters(request: SearchRequest) {
  const filters: string[] = [];
  if (request.minPrice !== undefined) filters.push(`price>=${request.minPrice}`);
  if (request.maxPrice !== undefined) filters.push(`price<=${request.maxPrice}`);
  if (request.minRating !== undefined) filters.push(`average_rating>=${request.minRating}`);
  return filters;
}

const toList = (counts: Record<string, number> | undefined) =>
  Object.entries(counts ?? {})
    .map(([value, count]) => ({ value, count }))
    .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value));

export async function searchProducts(request: SearchRequest, signal?: AbortSignal): Promise<SearchResult> {
  const base = {
    query: request.query,
    distinct: true,
    typoTolerance: false,
    enablePersonalization: false,
    maxValuesPerFacet: 100,
    attributesToHighlight: [],
  };
  const refined = FACETS.filter((facet) => request.refinements[facet]?.length);

  const queries = [
    {
      ...base,
      hitsPerPage: HITS_PER_PAGE,
      page: request.page - 1,
      facets: [...FACETS, 'price'],
      facetFilters: facetFilters(request),
      numericFilters: numericFilters(request),
    },
    // Counts for each refined facet as if it weren't refined.
    ...refined.map((facet) => ({
      ...base,
      hitsPerPage: 0,
      facets: [facet],
      facetFilters: facetFilters(request, facet),
      numericFilters: numericFilters(request),
    })),
  ].map((params) => ({ indexName: indexName(request.language), params: new URLSearchParams(toParams(params)).toString() }));

  const response = await fetch(`https://${env.algoliaAppId}-dsn.algolia.net/1/indexes/*/queries`, {
    method: 'POST',
    headers: {
      'X-Algolia-Application-Id': env.algoliaAppId,
      'X-Algolia-API-Key': env.algoliaSearchKey,
    },
    body: JSON.stringify({ requests: queries }),
    signal,
  });
  const data = (await response.json()) as { results?: AlgoliaResponse[]; message?: string };
  if (!response.ok || !data.results) throw new Error(data.message ?? 'Search is unavailable right now.');

  const [main, ...disjunctive] = data.results;
  const facets = Object.fromEntries(FACETS.map((facet) => [facet, toList(main.facets?.[facet])])) as SearchResult['facets'];
  refined.forEach((facet, i) => {
    facets[facet] = toList(disjunctive[i]?.facets?.[facet]);
  });

  return {
    hits: main.hits ?? [],
    total: main.nbHits ?? 0,
    totalPages: main.nbPages ?? 0,
    facets,
    priceStats: main.facets_stats?.price,
  };
}

/** Algolia's `params` string wants arrays JSON-encoded. */
function toParams(params: Record<string, unknown>) {
  return Object.fromEntries(Object.entries(params).map(([key, value]) => [key, typeof value === 'string' ? value : JSON.stringify(value)]));
}

/** Shapes a hit like an API listing product so it can use <ProductCard>. */
export function hitToProduct(hit: SearchHit): ProductSummary {
  const sale = hit.special_price ?? null;
  return {
    id: hit.product_id,
    product_id: hit.product_id,
    slug: hit.slug,
    product_name: hit.product_name,
    featured_image_name: hit.featured_image_name,
    price: String(hit.price),
    discount_price: sale !== null && sale > 0 && sale < hit.price ? String(sale) : null,
    avg_rating: hit.average_rating ?? null,
    store_name: hit.store_name,
  };
}
