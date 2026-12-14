import { api } from '@/lib/api/client';
import { ENDPOINTS } from '@/lib/api/endpoints';
import type { ApiResponse } from '@/lib/api/types';
import type { ProductSummary } from '@/features/products/types';

export const OPTIONS_PAGE_SIZE = 10;

export interface SimilarProduct extends ProductSummary {
  brand?: string | null;
  matched_colors?: string[];
  matched_styles?: string[];
}

export interface SourceProduct {
  slug: string;
  product_name: string;
  featured_image_name: string | null;
  featured_dir_name?: string | null;
  gallery?: { image_name: string }[];
}

interface SeeMoreOptionsResponse extends ApiResponse {
  products?: SimilarProduct[];
  data?: { product?: SourceProduct; look?: { colors?: string[]; styles?: string[] } };
  paginate?: { total_records: number }[];
}

export interface SeeMoreOptionsRequest {
  /** Numeric product id or product slug, as in the URL. */
  id: string;
  colors: string[];
  styles: string[];
  page: number;
  userId?: string;
}

export const seeMoreOptionsApi = {
  /** Products like the given one, optionally narrowed to some of its colours/styles. */
  list: async ({ id, colors, styles, page, userId }: SeeMoreOptionsRequest) => {
    const response = await api.get<SeeMoreOptionsResponse>(ENDPOINTS.catalog.seeMoreOptions, {
      page,
      per_page: OPTIONS_PAGE_SIZE,
      ...(/^\d+$/.test(id) ? { product_id: id } : { slug: id }),
      ...(colors.length ? { color: colors.join(',') } : {}),
      ...(styles.length ? { style: styles.join(',') } : {}),
      ...(userId ? { user_id: userId } : {}),
    });
    return {
      source: response.data?.product ?? null,
      colors: response.data?.look?.colors ?? [],
      styles: response.data?.look?.styles ?? [],
      products: response.products ?? [],
      total: response.paginate?.[0]?.total_records ?? 0,
    };
  },
};
