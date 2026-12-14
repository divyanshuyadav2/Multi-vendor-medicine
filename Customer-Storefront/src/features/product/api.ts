import { api } from '@/lib/api/client';
import { ENDPOINTS } from '@/lib/api/endpoints';
import { ApiError, type ApiResponse } from '@/lib/api/types';
import type { ProductDetails, ProductVariant } from './types';

interface DetailsResponse extends ApiResponse {
  /** A list, or the string "No record found" for an unknown slug. */
  records?: ProductDetails[] | string;
  /** Public site URL, used for share links. */
  app_web_url?: string;
}

interface VariantResponse extends ApiResponse {
  selected?: ProductVariant | null;
}

interface FollowResponse extends ApiResponse {
  is_following?: boolean;
  following?: boolean;
  followers_count?: number;
  follower_count?: number;
  total_followers?: number;
  data?: Omit<FollowResponse, 'data'>;
}

function followState(response: FollowResponse) {
  const source = { ...response, ...response.data };
  return {
    following: Boolean(source.is_following ?? source.following),
    followers: Number(source.followers_count ?? source.follower_count ?? source.total_followers ?? 0),
  };
}

export const productApi = {
  details: async (slug: string, userId: string | undefined) => {
    const response = await api.get<DetailsResponse>(`${ENDPOINTS.product.details}${encodeURIComponent(slug)}`, {
      // The API expects `false` for guests.
      user_id: userId ?? 'false',
    });
    const product = Array.isArray(response.records) ? response.records[0] : undefined;
    if (!product) throw new ApiError(response.message || 'Product not found', { payload: response });
    return { product, siteUrl: response.app_web_url ?? null };
  },

  /**
   * Best match for the values chosen so far; `null` when nothing matches. The API
   * can send `id: null` with real details (stock row, images), so that still counts.
   */
  variant: async (productId: number, selection: { attribute_id: number; attribute_value_id: number }[]) => {
    const response = await api.post<VariantResponse>(ENDPOINTS.product.variant, {
      attribute: selection.map((item) => ({ product_id: productId, ...item })),
    });
    const match = response.selected;
    return match && (match.id || match.inventory_id || match.sku || match.images?.length) ? match : null;
  },

  followStatus: async (storeId: number) => followState(await api.get<FollowResponse>(ENDPOINTS.product.followStatus, { store_id: storeId })),

  setFollowing: async (storeId: number, follow: boolean) =>
    followState(await api.post<FollowResponse>(follow ? ENDPOINTS.product.follow : ENDPOINTS.product.unfollow, { store_id: storeId })),
};
