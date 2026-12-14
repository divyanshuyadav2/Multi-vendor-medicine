import 'server-only';
import { cacheLife } from 'next/cache';
import { env } from '@/config/env';
import type { Language } from '@/i18n/config';
import { storageImageUrl } from '@/features/products/utils';
import type { ProductDetails } from './types';

/**
 * Title, description and image for <head> and link previews. Cached for an
 * hour per product and language; the page itself loads live data in the browser.
 */
export async function getProductMeta(slug: string, language: Language) {
  'use cache';
  cacheLife('hours');
  try {
    const url = `${env.apiUrl}get_product_details/${encodeURIComponent(slug)}?user_id=false&language_code=${language}`;
    const response = await fetch(url, { headers: { 'country-id': '1' } });
    const data = (await response.json()) as { records?: ProductDetails[] | string };
    const product = Array.isArray(data.records) ? data.records[0] : undefined;
    if (!product) return null;
    return {
      title: product.meta_title || product.product_name,
      description: product.meta_description || product.description?.replace(/<[^>]+>/g, '').slice(0, 160) || undefined,
      keywords: product.meta_keywords || undefined,
      image: storageImageUrl(product.featured_image_name ?? product.gallery?.[0]?.image_name, product.featured_dir_name),
    };
  } catch {
    return null;
  }
}
