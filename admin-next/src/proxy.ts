import { NextResponse, type NextRequest } from "next/server";
import { isTokenExpired } from "@/core/auth/jwt";
import { HOME_PATH, LOGIN_PATH, isPublicPath } from "@/core/auth/routes";
import { legacyRedirect } from "@/core/routing/legacyRoutes";
import { pageAccess } from "@/shared/layout/pageAccess.server";

const FORBIDDEN_PATH = "/forbidden";
const HOME_REDIRECT = "/";

/**
 * Route protection (replaces Angular AuthGuard + LogedinAuthGuard).
 * 1. A non-expired token cookie must exist (else: login).
 * 2. The backend says what the role allows (`GET me`), and the page must be open to it (else: 403 page).
 * The backend still verifies every API call; this keeps a page the role cannot use from being served at all.
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const renamed = legacyRedirect(pathname);
  if (renamed) {
    const url = request.nextUrl.clone();
    url.pathname = renamed;
    return NextResponse.redirect(url, 308);
  }

  const cookieName = `${process.env.SESSION_COOKIE_PREFIX ?? "THEIA-ADMIN"}-USER`;
  const token = request.cookies.get(cookieName)?.value;
  const signedIn = Boolean(token) && !isTokenExpired(token as string);

  if (isPublicPath(pathname)) {
    return signedIn ? NextResponse.redirect(new URL(HOME_PATH, request.url)) : NextResponse.next();
  }
  if (!signedIn) {
    const res = NextResponse.redirect(new URL(LOGIN_PATH, request.url));
    if (token) res.cookies.delete(cookieName); // stale or expired cookie
    return res;
  }

  // Signed in. The cookie only proves there was a login; whether THIS role may open THIS page is asked of the backend
  // on every page request, because the permissions kept in the browser can be edited by whoever uses it.
  if (pathname !== FORBIDDEN_PATH) {
    const { access, home } = await pageAccess(
      pathname,
      token as string,
      process.env.BACKEND_API_URL ?? "",
    );
    if (access === "signed-out") {
      const res = NextResponse.redirect(new URL(LOGIN_PATH, request.url));
      res.cookies.delete(cookieName);
      return res;
    }
    // "/" and the dashboard are where people land: someone who may not use the dashboard goes to their own first page
    // instead of meeting a dead end.
    if (
      (pathname === HOME_REDIRECT || (access === "denied" && pathname === HOME_PATH)) &&
      home !== pathname
    ) {
      return NextResponse.redirect(new URL(home, request.url));
    }
    if (access !== "allowed") {
      const url = request.nextUrl.clone();
      url.pathname = FORBIDDEN_PATH;
      url.search = "";
      return NextResponse.rewrite(url, { status: access === "denied" ? 403 : 503 });
    }
  }
  return NextResponse.next();
}

export const config = {
  // Skip API routes (they enforce auth themselves), Next internals and static files.
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};
