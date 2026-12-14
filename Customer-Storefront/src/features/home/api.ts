import { api } from '@/lib/api/client';
import { ENDPOINTS } from '@/lib/api/endpoints';
import type { ApiResponse } from '@/lib/api/types';
import type { ProductSummary } from '@/features/products/types';

export type HomeRailKey = 'new_releases' | 'most_viewed' | 'recommended' | 'top_sellers' | 'top_rated' | 'limited_time_deals';

export type HomeProducts = Partial<Record<HomeRailKey, ProductSummary[]>>;

interface HomeResponse extends ApiResponse {
  products?: HomeProducts;
}

export interface HomeRequest {
  lat: number;
  lng: number;
  /** The API expects `false` for guests. */
  user_id: string | false;
}

export const homeApi = {
  products: async (body: HomeRequest) => (await api.post<HomeResponse>(ENDPOINTS.home.products, body)).products ?? {},
};

export interface HomeRail {
  key: HomeRailKey;
  /** i18n key. */
  title: string;
  /** `key` param for the "See More" listing (/category/browse). */
  seeMoreKey: string;
  bestSeller?: boolean;
}

/**
 * Rails in display order. `limited_time_deals` is returned by the API but was
 * switched off in the Angular home page, so it stays off here too.
 */
export const HOME_RAILS: HomeRail[] = [
  { key: 'new_releases', title: 'New Release', seeMoreKey: 'new_releases' },
  { key: 'most_viewed', title: 'Most Viewed', seeMoreKey: 'most_viewed' },
  { key: 'recommended', title: 'Recommended For You', seeMoreKey: 'recommended_for_you' },
  { key: 'top_sellers', title: 'Best Sellers', seeMoreKey: 'top_sellers', bestSeller: true },
  { key: 'top_rated', title: 'Top Rated', seeMoreKey: 'top_rated' },
];
