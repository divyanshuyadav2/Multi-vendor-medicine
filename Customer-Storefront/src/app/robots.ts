import type { MetadataRoute } from 'next';
import { GUEST_ONLY_ROUTE_PREFIXES, PROTECTED_ROUTE_PREFIXES } from '@/config/routes';
import { env } from '@/config/env';

/** /robots.txt: shop pages are crawlable; account, checkout and sign-in pages are not. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: [...PROTECTED_ROUTE_PREFIXES, ...GUEST_ONLY_ROUTE_PREFIXES, '/viewcart', '/verify-email', '/vendor-signup/create', '/vendor-signup/india'],
    },
    ...(env.siteUrl && { sitemap: `${env.siteUrl}/sitemap.xml` }),
  };
}
