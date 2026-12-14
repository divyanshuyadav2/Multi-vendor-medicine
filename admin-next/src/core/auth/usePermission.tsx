"use client";

import { hasPermission } from "./permissions";
import { useSessionStore } from "./sessionStore";

/** Replaces the 29 repeated `auth.checkpermission(...)` calls. */
export function usePermission(module: string, action: string): boolean {
  const user = useSessionStore((s) => s.user);
  // Admins can do everything (their role has no permission list). The server enforces this too.
  if (user?.user_type === "admin") return true;
  return hasPermission(user?.permissions, module, action);
}

/** Renders children only when the user holds the permission. */
export function Can({
  module,
  action,
  children,
  fallback = null,
}: {
  module: string;
  action: string;
  children: React.ReactNode;
  fallback?: React.ReactNode;
}) {
  return usePermission(module, action) ? <>{children}</> : <>{fallback}</>;
}
