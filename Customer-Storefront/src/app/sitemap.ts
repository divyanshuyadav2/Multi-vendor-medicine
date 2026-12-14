import type { MetadataRoute } from 'next';
import { ROUTES } from '@/config/routes';
import { env } from '@/config/env';

interface CategoryResponse {
  records?: { slug?: string; parent_id?: number }[];
}

/** Top-level categories for the sitemap; an unreachable API just leaves them out. */
async function categorySlugs() {
  try {
    const response = await fetch(`${env.apiUrl}get_category?language_code=en`, { headers: { Accept: 'application/json' } });
    if (!response.ok) return [];
    const data = (await response.json()) as CategoryResponse;
    return (data.records ?? []).flatMap((category) => (category.slug ? [category.slug] : []));
  } catch {
    return [];
  }
}

/**
 * /sitemap.xml: the public pages and the top-level categories (built with the
 * site; rebuild to refresh). Needs NEXT_PUBLIC_SITE_URL for absolute URLs.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = env.siteUrl;
  const pages: { path: string; priority: number; changeFrequency: 'daily' | 'weekly' | 'monthly' }[] = [
    { path: ROUTES.home, priority: 1, changeFrequency: 'daily' },
    { path: ROUTES.vendorSignUp, priority: 0.5, changeFrequency: 'monthly' },
    { path: ROUTES.vendorAgreement, priority: 0.3, changeFrequency: 'monthly' },
    { path: ROUTES.privacyPolicy, priority: 0.3, changeFrequency: 'monthly' },
    { path: ROUTES.termsOfUse, priority: 0.3, changeFrequency: 'monthly' },
    ...(await categorySlugs()).map((slug) => ({ path: ROUTES.category(slug), priority: 0.8, changeFrequency: 'daily' as const })),
  ];
  return pages.map((page) => ({ url: `${base}${page.path}`, changeFrequency: page.changeFrequency, priority: page.priority }));
}
