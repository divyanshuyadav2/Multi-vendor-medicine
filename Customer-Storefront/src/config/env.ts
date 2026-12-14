/**
 * Typed access to public environment variables.
 *
 * NEXT_PUBLIC_* values are inlined at build time, so each one must be
 * referenced with a literal `process.env.NEXT_PUBLIC_X` expression.
 */

function required(name: string, value: string | undefined): string {
  if (!value) {
    throw new Error(`Missing environment variable: ${name}. See .env.example`);
  }
  return value.trim();
}

export const env = {
  apiUrl: required('NEXT_PUBLIC_API_URL', process.env.NEXT_PUBLIC_API_URL),
  appName: required('NEXT_PUBLIC_APP_NAME', process.env.NEXT_PUBLIC_APP_NAME),
  requestEncodeKey: required('NEXT_PUBLIC_REQUEST_ENCODE_KEY', process.env.NEXT_PUBLIC_REQUEST_ENCODE_KEY),
  storageUrl: required('NEXT_PUBLIC_STORAGE_URL', process.env.NEXT_PUBLIC_STORAGE_URL),
  /** Optional: without it the location picker shows a configuration notice. */
  googleMapsApiKey: process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY?.trim() ?? '',
  /** Optional: without these the search page shows a configuration notice. Search-only key. */
  algoliaAppId: process.env.NEXT_PUBLIC_ALGOLIA_APP_ID?.trim() ?? '',
  algoliaSearchKey: process.env.NEXT_PUBLIC_ALGOLIA_SEARCH_KEY?.trim() ?? '',
  /** Stripe publishable key (pk_...); card payment is unavailable without it. */
  stripePublishableKey: process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY?.trim() ?? '',
  /** Optional public address of this site (e.g. https://pantheia.com): used by robots.txt, the sitemap and share previews. */
  siteUrl: (process.env.NEXT_PUBLIC_SITE_URL?.trim() ?? '').replace(/\/+$/, ''),
  /** Optional full URL of the photo-search service (e.g. the Django matcher). Empty: the main API's product/image-search. */
  imageSearchUrl: process.env.NEXT_PUBLIC_IMAGE_SEARCH_URL?.trim() ?? '',
} as const;
