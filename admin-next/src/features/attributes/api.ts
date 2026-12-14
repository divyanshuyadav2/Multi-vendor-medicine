import { http } from "@/core/auth";
import { legacyListFetcher } from "@/shared/list/legacyList";
import type { Attribute } from "./types";

/** Query key shared by the list and the form, so saving refreshes the list. */
export const ATTRIBUTES_KEY = "attributes";

const ENDPOINT = {
  list: "product/attribute/list",
  create: "product/attribute/create",
  update: (id: number) => `product/attribute/update/${id}`,
  remove: (id: number) => `product/attribute/delete/${id}`,
} as const;

interface Envelope {
  status: boolean;
  message?: string;
}

export const fetchAttributes = legacyListFetcher<Attribute>(ENDPOINT.list);

export async function fetchAttribute(id: number, signal?: AbortSignal): Promise<Attribute | null> {
  const res = await http.get<{ records?: Attribute[] }>(`${ENDPOINT.list}/${id}`, { signal });
  return res.records?.[0] ?? null;
}

/** The old form always sent the type "Check Box" (its type picker was commented out). Kept. */
export const saveAttribute = ({ id, name }: { id?: number; name: string }) =>
  http.post<Envelope>(id ? ENDPOINT.update(id) : ENDPOINT.create, {
    attribute_name: name,
    type: "Check Box",
  });

export const deleteAttribute = (id: number) => http.delete<Envelope>(ENDPOINT.remove(id));

const ASSIGN = {
  search: "product/attribute/products/search",
  add: "product/attribute/products/add",
  remove: "product/attribute/products/remove",
} as const;

/** A product offered in the "Add Item to list" box, marked when the attribute is already on it. */
export interface AssignableProduct {
  product_id: number;
  product_name: string | null;
  featured_image_url: string | null;
  product_store: { store_name?: string | null };
  already_added: boolean;
}

export async function searchAssignableProducts(
  attributeId: number,
  keyword: string,
  signal?: AbortSignal,
): Promise<AssignableProduct[]> {
  const res = await http.get<{ records?: AssignableProduct[] }>(ASSIGN.search, {
    params: { attribute_id: attributeId, keyword, per_page: 10 },
    signal,
  });
  return res.records ?? [];
}

export const addProductsToAttribute = (input: { attributeId: number; productIds: number[] }) =>
  http.post<Envelope>(ASSIGN.add, {
    attribute_id: input.attributeId,
    product_ids: input.productIds,
  });

export const removeProductFromAttribute = (input: { attributeId: number; productId: number }) =>
  http.post<Envelope>(ASSIGN.remove, {
    attribute_id: input.attributeId,
    product_id: input.productId,
  });
