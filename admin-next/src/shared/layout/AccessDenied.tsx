"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSessionStore } from "@/core/auth";
import { firstAllowedPath, isRouteAllowed } from "./menu/access";

/** "You do not have access": with a link to the first page the user can open (never to the page they are on). */
export function AccessDenied() {
  const pathname = usePathname();
  const user = useSessionStore((s) => s.user);
  const viewer = user ? { user_type: user.user_type, permissions: user.permissions } : null;
  const home = viewer ? firstAllowedPath(viewer) : null;
  const canGo = viewer && home && home !== pathname && isRouteAllowed(home, viewer);
  return (
    <div
      role="alert"
      className="mx-auto max-w-md rounded-lg border border-border bg-surface p-8 text-center"
    >
      <h1 className="mb-2 text-lg font-semibold">You do not have access to this page</h1>
      <p className="mb-4 text-sm text-muted">
        Your role does not include this section. Use the menu, or ask an administrator if you need
        it.
      </p>
      {canGo && (
        <Link href={home} className="text-primary underline">
          Go to the first page you can use
        </Link>
      )}
    </div>
  );
}
