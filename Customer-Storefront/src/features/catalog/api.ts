import { api } from '@/lib/api/client';
import { ENDPOINTS } from '@/lib/api/endpoints';
import type { ApiResponse } from '@/lib/api/types';
import type { ProductSummary } from '@/features/products/types';
import { listingRequestBody, PAGE_SIZE, type ListingFilters } from './listing';

/** Top-level category (header bar). */
export interface Category {
  id: number;
  category_name: string;
  slug: string;
  parent_id: number;
}

/** Category tree node (left sidebar). Depth varies per category. */
export interface CategoryNode {
  id: number;
  category_name: string;
  slug: string;
  check: boolean;
  sub_category: CategoryNode[];
}

/** Option in the search box category select. */
export interface SearchCategory {
  category_id: number;
  category_name: string;
  check: boolean;
}

/** Category shown in breadcrumbs and the "Categories" filter box. */
export interface CategoryLink {
  slug: string;
  category_name: string;
}

export interface ActiveCategory extends CategoryLink {
  category_id?: number;
  child?: CategoryLink[];
}

export interface StoreOption {
  id: number;
  store_name: string;
}

/** "Shop By Category" tile: `image_name` is a file in `dir_name` (older data: a JSON array string of paths). */
export interface CategoryTile extends CategoryLink {
  image_name?: string | null;
  dir_name?: string | null;
}

interface Paginate {
  total_records: number;
  current_page_records: number;
}

export interface CategoryProducts {
  products: ProductSummary[];
  /** The API sometimes reports 0 even when the page has products; see `listingTotal`. */
  total: number;
  activeCategory: ActiveCategory[];
  parents: CategoryLink[];
  stores: StoreOption[];
  subCategories: CategoryTile[];
  rails: {
    recommended_for_you: ProductSummary[];
    top_seller_products: ProductSummary[];
    best_price_products: ProductSummary[];
    top_rated: ProductSummary[];
  };
}

export type BrowseProducts = Pick<CategoryProducts, 'products' | 'total' | 'activeCategory' | 'parents' | 'stores'>;

interface CategoryResponse extends ApiResponse {
  products?: {
    product_list?: ProductSummary[];
    shop_by_category?: CategoryTile[];
    recommended_for_you?: ProductSummary[];
    top_seller_products?: ProductSummary[];
    best_price_products?: ProductSummary[];
    top_rated?: ProductSummary[];
    shop_by_store?: StoreOption[];
    active_category?: ActiveCategory[];
    parent?: CategoryLink[];
  };
  paginate?: Paginate[];
}

interface BrowseResponse extends ApiResponse {
  products?: ProductSummary[];
  data?: { shop_by_store?: StoreOption[]; active_category?: ActiveCategory[]; parent?: CategoryLink[] };
  paginate?: Paginate[];
}

/**
 * Total result count. `get_product_by_category` returns total_records 0
 * alongside a full page, so never report fewer than the page shows.
 */
function listingTotal(paginate: Paginate[] | undefined, page: number, shown: number) {
  const total = paginate?.[0]?.total_records ?? 0;
  return Math.max(total, shown ? (page - 1) * PAGE_SIZE + shown : 0);
}

interface RecordsResponse<T> extends ApiResponse {
  records?: T[];
}

export const catalogApi = {
  headerCategories: async () => (await api.get<RecordsResponse<Category>>(ENDPOINTS.catalog.categories)).records ?? [],

  categoryTree: async () => (await api.post<RecordsResponse<CategoryNode>>(ENDPOINTS.catalog.sidebarCategories, {})).records ?? [],

  /** Same filter as Angular: only entries with `check === false` are offered. */
  searchCategories: async () =>
    ((await api.post<RecordsResponse<SearchCategory>>(ENDPOINTS.catalog.dropdownCategories, {})).records ?? []).filter((category) => category.check === false),

  categoryProducts: async (slug: string, filters: ListingFilters, location: { lat: number; lng: number }) => {
    const response = await api.post<CategoryResponse>(`${ENDPOINTS.catalog.categoryProducts}${encodeURIComponent(slug)}`, {
      ...listingRequestBody(filters, location),
      // This endpoint wants the ids as a JSON string; the browse endpoint takes an array.
      store_id: JSON.stringify(filters.storeIds),
    });
    const data = response.products ?? {};
    const products = data.product_list ?? [];
    return {
      products,
      total: listingTotal(response.paginate, filters.page, products.length),
      activeCategory: data.active_category ?? [],
      parents: data.parent ?? [],
      stores: data.shop_by_store ?? [],
      subCategories: data.shop_by_category ?? [],
      rails: {
        recommended_for_you: data.recommended_for_you ?? [],
        top_seller_products: data.top_seller_products ?? [],
        best_price_products: data.best_price_products ?? [],
        top_rated: data.top_rated ?? [],
      },
    } satisfies CategoryProducts;
  },

  /** "See More" listing for one rail (`key`) within a category, or all departments. */
  browseProducts: async (slug: string, key: string, filters: ListingFilters, location: { lat: number; lng: number }) => {
    const response = await api.post<BrowseResponse>(`${ENDPOINTS.catalog.seeMoreProduct}${encodeURIComponent(slug)}`, {
      ...listingRequestBody(filters, location),
      key,
      store_id: filters.storeIds,
    });
    const products = response.products ?? [];
    return {
      products,
      total: listingTotal(response.paginate, filters.page, products.length),
      activeCategory: response.data?.active_category ?? [],
      parents: response.data?.parent ?? [],
      stores: response.data?.shop_by_store ?? [],
    } satisfies BrowseProducts;
  },
};
