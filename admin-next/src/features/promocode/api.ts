import { http } from "@/core/auth";
import { legacyListFetcher } from "@/shared/list/legacyList";
import { toApiParams } from "@/shared/list/listParams";
import type { Product } from "@/features/products/types";
import type { buildPromoPayload } from "./promoForm";
import type { PromoCode, Recurrence } from "./types";

/** Query key shared by the list and the form, so saving refreshes the list. */
export const PROMOS_KEY = "promo-codes";
export const RECURRENCES_KEY = "recurrences";

interface Envelope {
  status: boolean;
  message?: string;
}

export const fetchPromoCodes = legacyListFetcher<PromoCode>("promo-codes");

export async function fetchPromoCode(id: number, signal?: AbortSignal): Promise<PromoCode | null> {
  const res = await http.get<Envelope & { data?: PromoCode }>(`promo-codes/${id}`, { signal });
  return res.status ? (res.data ?? null) : null;
}

type Payload = ReturnType<typeof buildPromoPayload>;

/** Add (no id) or change a promo code. */
export const savePromoCode = ({ id, payload }: { id?: number; payload: Payload }) =>
  id
    ? http.put<Envelope>(`promo-codes/${id}`, payload)
    : http.post<Envelope>("promo-codes", payload);

export const deletePromoCode = (id: number) => http.delete<Envelope>(`promo-codes/${id}`);

export async function fetchRecurrences(signal?: AbortSignal): Promise<Recurrence[]> {
  const res = await http.get<Envelope & { records?: Recurrence[] }>("recurrences", {
    params: { is_limit: 0 },
    signal,
  });
  return res.records ?? [];
}

export const PRODUCT_PAGE = 30;

/** One page of the products a promo code can hold (the products the signed-in user may see), found by name or SKU. */
export async function fetchProductPage(keyword: string, page: number, signal?: AbortSignal) {
  const res = await http.get<{ data?: Product[]; pagination?: { total: number } }>("product/list", {
    params: toApiParams(
      { page, perPage: PRODUCT_PAGE, keyword, orderBy: "", orderTo: "", alphabet: "All" },
      {},
    ),
    signal,
  });
  return { products: res.data ?? [], total: res.pagination?.total ?? 0 };
}
