/** Public (unauthenticated) pages. Everything else requires a session. Mirrors Angular `/account/auth/*`. */
export const PUBLIC_PATHS: readonly string[] = [
  "/login",
  "/forgot-password",
  "/reset-password",
  // Visual review page. Public in development only, protected in production builds.
  ...(process.env.NODE_ENV !== "production" ? ["/style-guide"] : []),
];

export const LOGIN_PATH = "/login";
export const HOME_PATH = "/dashboard";

export const isPublicPath = (pathname: string) =>
  PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));
