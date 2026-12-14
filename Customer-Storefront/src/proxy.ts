import { NextResponse, type NextRequest } from 'next/server';
import { GUEST_ONLY_ROUTE_PREFIXES, matchesRoutePrefix, PROTECTED_ROUTE_PREFIXES, ROUTES, safeReturnUrl } from '@/config/routes';
import { COOKIE_KEYS, cookieName } from '@/config/storage-keys';
import { isJwtExpired, readJwt } from '@/lib/jwt';

/**
 * Route guard (Angular: LogedinAuthGuard), run before the page renders.
 * An optimistic check on the token cookie only; the API still authorises
 * every request.
 */
export function proxy(request: NextRequest) {
  const { pathname, search, searchParams } = request.nextUrl;
  const payload = readJwt(request.cookies.get(cookieName(COOKIE_KEYS.token))?.value);
  const signedIn = payload !== null && !isJwtExpired(payload);

  if (!signedIn && matchesRoutePrefix(pathname, PROTECTED_ROUTE_PREFIXES)) {
    const loginUrl = new URL(ROUTES.login, request.url);
    loginUrl.searchParams.set('returnUrl', `${pathname}${search}`);
    return NextResponse.redirect(loginUrl);
  }

  if (signedIn && matchesRoutePrefix(pathname, GUEST_ONLY_ROUTE_PREFIXES)) {
    return NextResponse.redirect(new URL(safeReturnUrl(searchParams.get('returnUrl')), request.url));
  }

  return NextResponse.next();
}

// Must be literal values. Keep in sync with PROTECTED_ROUTE_PREFIXES and
// GUEST_ONLY_ROUTE_PREFIXES in config/routes.ts.
export const config = {
  matcher: [
    '/checkout/:path*',
    '/myaccount/:path*',
    '/shared-shopping-list/:path*',
    '/shopping-list/:path*',
    '/review/:path*',
    '/settings/:path*',
    '/order/:path*',
    '/cms/:path*',
    '/login',
    '/sign-up',
    '/forgot-password',
    '/reset-password/:path*',
  ],
};
