import "server-only";
import type { ModulePermission } from "@/core/auth/types";
import { firstAllowedPath, isRouteAllowed } from "./menu/access";

/**
 * The server's own check of a page request. It asks the backend who the token belongs to and what the role allows
 * (`GET me`, read from the database), and never uses the copy of the permissions that the browser keeps (anyone can
 * edit that in the developer tools). Answers are kept a few seconds so a page with many requests asks once.
 */
export type PageAccess = "allowed" | "denied" | "signed-out" | "unavailable";

interface Viewer {
  user_type: string;
  permissions: ModulePermission[];
}

const KEEP_MS = 15_000;
const MAX_KEPT = 500;
const kept = new Map<string, { until: number; viewer: Viewer }>();

async function whoIs(
  backendUrl: string,
  token: string,
): Promise<Viewer | "signed-out" | "unavailable"> {
  const hit = kept.get(token);
  if (hit && hit.until > Date.now()) return hit.viewer;
  let res: Response;
  try {
    res = await fetch(`${backendUrl.replace(/\/+$/, "")}/me`, {
      headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
      signal: AbortSignal.timeout(5_000),
      cache: "no-store",
    });
  } catch {
    return "unavailable";
  }
  if (res.status === 401) return "signed-out";
  if (res.status === 403) return { user_type: "user", permissions: [] }; // a customer: no panel page at all
  if (!res.ok) return "unavailable";
  const records = ((await res.json()) as { records?: Viewer }).records;
  if (!records?.user_type) return "unavailable";
  const viewer = { user_type: records.user_type, permissions: records.permissions ?? [] };
  if (kept.size >= MAX_KEPT) kept.clear();
  kept.set(token, { until: Date.now() + KEEP_MS, viewer });
  return viewer;
}

/** May the holder of this token open this page? Closed when the backend cannot be asked. `home` is where they belong. */
export async function pageAccess(
  pathname: string,
  token: string,
  backendUrl: string,
): Promise<{ access: PageAccess; home: string }> {
  const viewer = await whoIs(backendUrl, token);
  if (viewer === "signed-out" || viewer === "unavailable")
    return { access: viewer, home: "/dashboard" };
  return {
    access: isRouteAllowed(pathname, viewer) ? "allowed" : "denied",
    home: firstAllowedPath(viewer),
  };
}
