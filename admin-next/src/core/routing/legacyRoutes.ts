/**
 * Angular used a few mixed-case URLs. New routes are lowercase kebab-case, so the old URLs
 * (bookmarks, emailed links) redirect permanently. Add a line whenever a route is renamed.
 *
 * This runs in proxy.ts and not in next.config `redirects()`: Next matches config redirects
 * case-insensitively, so "/product/product-List" -> "/product/product-list" would redirect to itself forever.
 */
export const LEGACY_ROUTES: Readonly<Record<string, string>> = {
  "/product/product-List": "/product/product-list",
  "/user-management/VendordetailsIndia": "/user-management/vendor-details-india",
  "/user-management/VendordetailsPanama": "/user-management/vendor-details-panama",
};

/** Exact, case-sensitive match. Returns the new path, or undefined if the path is not a legacy one. */
export const legacyRedirect = (pathname: string): string | undefined =>
  Object.hasOwn(LEGACY_ROUTES, pathname) ? LEGACY_ROUTES[pathname] : undefined;
