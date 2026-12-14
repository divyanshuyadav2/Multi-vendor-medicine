import { api } from '@/lib/api/client';
import { ENDPOINTS } from '@/lib/api/endpoints';
import { ApiError, type ApiResponse } from '@/lib/api/types';

/** A category feature the shopper can rate on its own ("Battery", "Fit", ...). */
export interface FeatureRating {
  name: string;
  rating?: number;
  [key: string]: unknown;
}

/** The order line the review is for (left "Product Details" card). */
export interface ReviewOrderDetail {
  product_name?: string;
  price?: string | number;
  quantity?: string | number;
  store_name?: string;
  orderDate?: string;
  custom_order_id?: string;
  status?: string;
  featured_image_name?: string | null;
  featured_dir_name?: string | null;
  gallery?: { image_name?: string; dir_name?: string | null }[];
}

/** The shopper's earlier review of this product; the form edits it. */
export interface ExistingReview {
  id: number;
  title?: string;
  description?: string;
  rating?: number;
  image?: string[] | null;
  feature_rating?: FeatureRating[] | null;
}

interface PermissionResponse extends ApiResponse {
  review_status?: boolean | number;
  order_detail?: ReviewOrderDetail | [] | null;
  username?: string;
  category_features?: FeatureRating[] | null;
  reviews?: ExistingReview[];
}

export interface ReviewPermission {
  /** Only shoppers who bought and received the product may review it. */
  allowed: boolean;
  orderDetail: ReviewOrderDetail | null;
  username: string;
  features: FeatureRating[];
  review: ExistingReview | null;
}

export interface ReviewPayload {
  title: string;
  description: string;
  rating: number;
  product_id: string;
  image: string[];
  video: string[];
  /** The profile name, or "anonymous". */
  username: string;
  feature_rating: FeatureRating[];
  /** Set when editing an earlier review. */
  review_id?: number;
}

function toPermission(response: PermissionResponse): ReviewPermission {
  const detail = response.order_detail;
  const review = response.reviews?.[0] ?? null;
  return {
    allowed: Boolean(response.review_status),
    orderDetail: detail && !Array.isArray(detail) && Object.keys(detail).length ? detail : null,
    username: response.username ?? '',
    // An earlier review brings back its own feature ratings.
    features: (review ? review.feature_rating : response.category_features) ?? [],
    review,
  };
}

export const reviewApi = {
  permission: async (productId: string) => {
    try {
      return toPermission(await api.get<PermissionResponse>(ENDPOINTS.review.permission + encodeURIComponent(productId)));
    } catch (error) {
      // A `status: false` reply still says whether the shopper may review.
      if (error instanceof ApiError && error.httpStatus === undefined && error.payload && typeof error.payload === 'object')
        return toPermission(error.payload as PermissionResponse);
      throw error;
    }
  },
  submit: (payload: ReviewPayload) => api.post(ENDPOINTS.review.add, payload),
};
