"use client";

import { usePathname } from "next/navigation";
import { useSessionStore } from "@/core/auth";
import { AccessDenied } from "./AccessDenied";
import { isRouteAllowed } from "./menu/access";

/** Shows the page only to a user who may open it; anyone else is told so (the menu hides links, this closes the URL). */
export function RouteGuard({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const user = useSessionStore((s) => s.user);
  if (!user) return <>{children}</>;
  if (isRouteAllowed(pathname, { user_type: user.user_type, permissions: user.permissions })) {
    return <>{children}</>;
  }
  return <AccessDenied />;
}
