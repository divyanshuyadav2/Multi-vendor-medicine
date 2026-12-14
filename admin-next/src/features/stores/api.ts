import { http } from "@/core/auth";
import { legacyListFetcher } from "@/shared/list/legacyList";
import type { StoreDetail, StoreRow } from "./types";

/** Query key shared by the list, the view screen and the form, so a change refreshes the list. */
export const STORES_KEY = "stores";

/** The stores of one owner (vendor) when `supplierId` is given, else every store the user may see. */
export const storeListFetcher = (supplierId?: string) =>
  legacyListFetcher<StoreRow>("store/list", {
    alphabet: true,
    extra: supplierId ? { supplier_id: supplierId } : undefined,
  });

export async function fetchStore(id: number, signal?: AbortSignal): Promise<StoreDetail | null> {
  const res = await http.get<{ records?: StoreDetail[] }>("store/list", {
    params: { store_id: id },
    signal,
  });
  return res.records?.[0] ?? null;
}

export const deleteStore = (id: number) =>
  http.delete<{ status: boolean; message?: string }>(`store/delete/${id}`);

/** The stores to pick from (id and name), every named store the user may see. */
export async function fetchStoreChoices(signal?: AbortSignal) {
  const res = await http.get<{ records?: { id: number; store_name: string }[] }>("store/list", {
    // every named store, not one page: a picker lists them all
    params: { is_limit: 0, named: 1 },
    signal,
  });
  return res.records ?? [];
}
