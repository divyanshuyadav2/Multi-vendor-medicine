import { api } from '@/lib/api/client';
import { ENDPOINTS } from '@/lib/api/endpoints';
import type { ApiResponse } from '@/lib/api/types';
import type { OfferDiscount, RecurringOffer } from './types';

interface RawDiscount {
  value?: string | number;
  type?: string;
}

interface RawOffer {
  id: number;
  name?: string;
  status?: string;
  product_ids?: number[];
  start_date?: string | null;
  offer?: { first_order?: RawDiscount; recurring?: RawDiscount };
  recurrence?: { id: number; title: string; days?: number | null }[];
  recurrence_details?: { id: number; title: string; days?: number | null }[];
}

type OffersResponse = ApiResponse & Record<string, unknown>;

/** Older promos use flat fields instead of `offer` (Angular: normalizeRecurringPromo). */
interface LegacyFields {
  firstvalue?: string | number;
  firsttype?: string;
  value?: string | number;
  type?: string;
}

function discount(raw: RawDiscount | undefined): OfferDiscount {
  const type = String(raw?.type ?? '').toLowerCase();
  return {
    value: Number(raw?.value) || 0,
    type: type === 'percentage' || type === 'percent' ? 'percentage' : 'flat',
    raw: { value: raw?.value ?? null, type: raw?.type ?? null },
  };
}

const isOffer = (value: unknown): value is RawOffer => Boolean(value && typeof value === 'object' && !Array.isArray(value) && (value as RawOffer).id != null);

/** The promo list in any of the shapes the API has used (Angular: extractRecurringList). */
function extractOffers(response: OffersResponse): RawOffer[] {
  const single = response as unknown;
  if (isOffer(single) && (single.recurrence || single.recurrence_details || single.offer || single.name)) return [single];
  const get = (value: unknown, key: string) => (value && typeof value === 'object' ? (value as Record<string, unknown>)[key] : undefined);
  const candidates = [
    response.records,
    response.data,
    response.result,
    response.promos,
    get(response.records, 'data'),
    get(response.data, 'data'),
    get(response.data, 'records'),
    get(response.records, 'list'),
  ];
  for (const candidate of candidates) {
    if (Array.isArray(candidate)) return candidate as RawOffer[];
    if (isOffer(candidate) && (candidate.recurrence || candidate.offer)) return [candidate];
  }
  return [];
}

export const recurringApi = {
  /** Active subscribe-and-save offers for these products. */
  byProducts: async (productIds: number[]): Promise<RecurringOffer[]> => {
    const response = await api.post<OffersResponse>(ENDPOINTS.cart.recurringPromosByProducts, { product_ids: productIds });
    return extractOffers(response)
      .filter((offer) => !offer.status || String(offer.status).toLowerCase() === 'active')
      .map((offer) => ({
        id: offer.id,
        name: offer.name ?? '',
        productIds: offer.product_ids ?? [],
        startDate: offer.start_date ?? null,
        firstOrder: discount(offer.offer?.first_order ?? { value: (offer as LegacyFields).firstvalue, type: (offer as LegacyFields).firsttype }),
        recurring: discount(offer.offer?.recurring ?? { value: (offer as LegacyFields).value, type: (offer as LegacyFields).type }),
        plans: (offer.recurrence ?? offer.recurrence_details ?? []).map((plan) => ({
          id: plan.id,
          title: plan.title,
          days: plan.days ?? null,
        })),
      }));
  },
};

/** The offer that applies to a product, if any. */
export function offerForProduct(offers: RecurringOffer[], productId: number) {
  return (
    offers.find((offer) => offer.productIds.includes(productId)) ??
    offers.find((offer) => !offer.productIds.length) ??
    // Angular: a by-products call for one product answers with that product's promo.
    offers[0]
  );
}
