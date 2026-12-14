import { env } from '@/config/env';
import { api } from '@/lib/api/client';
import { ENDPOINTS } from '@/lib/api/endpoints';
import type { ApiResponse } from '@/lib/api/types';
import type { ItemNotes, ListDetail, ListItem, SearchProduct, ShoppingList } from './types';

export type { ShoppingList } from './types';

interface ShoppingListsResponse extends ApiResponse {
  records?: ShoppingList[];
}

interface ListItemResponse extends ApiResponse {
  shopping_list_name?: string;
}

interface ListProductsResponse extends ApiResponse {
  shopping_list_name?: string;
  is_primary?: number | string;
  estimated_total?: number | string;
  records?: ListItem[];
}

interface SearchResponse extends ApiResponse {
  records?: SearchProduct[];
}

export const shoppingListApi = {
  /** The user's lists; `search` filters by name on the server (as Angular did). */
  lists: async (search = '') =>
    (await api.get<ShoppingListsResponse>(ENDPOINTS.shoppingList.list, search ? { search: encodeURIComponent(search) } : undefined)).records ?? [],

  create: (body: { name: string; is_primary: 0 | 1 }) => api.post(ENDPOINTS.shoppingList.create, body),

  update: (listId: number, body: { name: string; is_primary: 0 | 1 }) => api.post(`${ENDPOINTS.shoppingList.update}${listId}`, body),

  remove: (listId: number) => api.delete(`${ENDPOINTS.shoppingList.delete}${listId}`),

  /** The list's name and products (also used for the shared-list page). */
  detail: async (listId: number): Promise<ListDetail> => {
    const response = await api.post<ListProductsResponse>(ENDPOINTS.shoppingList.products, { shopping_list_id: listId });
    return {
      name: response.shopping_list_name ?? '',
      isPrimary: Number(response.is_primary) || 0,
      items: response.records ?? [],
      estimatedTotal: Number(response.estimated_total) || 0,
    };
  },

  addProduct: (productId: number, listId: number) =>
    api.post<ListItemResponse>(ENDPOINTS.shoppingList.addProduct, {
      keyword: null,
      product_id: productId,
      shopping_list_id: listId,
    }),

  /** `id` is the product id from the heart dialog, the item's `id` from the list page (as in Angular). */
  removeProduct: (id: number, listId: number) => api.delete<ListItemResponse>(`${ENDPOINTS.shoppingList.removeProduct}${id}/${listId}`),

  setNotes: (listId: number, productId: number, notes: ItemNotes) =>
    api.post(ENDPOINTS.shoppingList.setComment, { ...notes, product_id: productId, shopping_list_id: listId }),

  /** `productIds` in their new order. */
  reorder: (listId: number, productIds: number[]) => api.post(ENDPOINTS.shoppingList.reorder, { shopping_list_id: listId, products: productIds.join(',') }),

  searchProducts: async (keyword: string) => (await api.get<SearchResponse>(ENDPOINTS.catalog.productSearchList, { keyword })).records ?? [],

  /** Photo search (docs/IMAGE-SEARCH-API.md): best matches first. */
  searchByImage: async (file: File) => {
    const body = new FormData();
    body.append('image', file);
    return (await api.post<SearchResponse>(env.imageSearchUrl || ENDPOINTS.catalog.productImageSearch, body)).records ?? [];
  },
};

/** Primary list first, then newest first (same order as Angular). */
export function sortLists(lists: ShoppingList[]) {
  return lists.slice().sort((a, b) => b.is_primary - a.is_primary || b.id - a.id);
}
