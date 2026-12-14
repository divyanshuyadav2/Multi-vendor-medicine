import { http } from "@/core/auth";
import { toApiParams } from "@/shared/list/listParams";
import type { ListFetcher } from "@/shared/list/useServerList";
import type { Product } from "./types";

/** Query key shared by the list and the forms, so saving refreshes the list. */
export const PRODUCTS_KEY = "products";

const ENDPOINT = { list: "product/list", remove: (id: number) => `product/delete/${id}` } as const;

interface ProductListResponse {
  status: boolean;
  data?: Product[];
  pagination?: { total: number };
}

/** The product list answers with `data` and `pagination.total` (the other lists use `records` and `paginate`). */
export const fetchProducts: ListFetcher<Product> = async (params, signal) => {
  const res = await http.get<ProductListResponse>(ENDPOINT.list, {
    params: toApiParams(params, { alphabet: true }),
    signal,
  });
  return { records: res.data ?? [], total: res.pagination?.total ?? 0 };
};

/** The products one attribute is assigned to (the same list, narrowed by the server). */
export const attributeProductsKey = (attributeId: number) => `attribute-products-${attributeId}`;
export const fetchProductsOfAttribute =
  (attributeId: number): ListFetcher<Product> =>
  async (params, signal) => {
    const res = await http.get<ProductListResponse>(ENDPOINT.list, {
      params: { ...toApiParams(params, { alphabet: true }), attribute_id: attributeId },
      signal,
    });
    return { records: res.data ?? [], total: res.pagination?.total ?? 0 };
  };

export const deleteProduct = (id: number) =>
  http.delete<{ status: boolean; message?: string }>(ENDPOINT.remove(id));
