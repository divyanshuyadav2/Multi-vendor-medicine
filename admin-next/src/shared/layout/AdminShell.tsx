"use client";

import { useRouter } from "next/navigation";
import { Suspense, useEffect } from "react";
import { LOGIN_PATH, logout, useSessionStore } from "@/core/auth";
import { Loader } from "@/shared/ui/Loader";
import { cn } from "@/shared/utils/cn";
import { useLayoutStore } from "./layoutStore";
import { RouteGuard } from "./RouteGuard";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";
import { useServerPermissions } from "./useServerPermissions";
import { useSessionReady } from "./useSessionReady";

/**
 * Frame for every signed-in page: topbar, sidebar, content. Port of Angular `vertical.component`.
 * (The Angular footer was commented out, so there is none.)
 */
export function AdminShell({
  children,
  topbarActions,
  chatMenuItem,
}: {
  children: React.ReactNode;
  /** Extra buttons in the top bar, given by the app (shared code cannot import features). */
  topbarActions?: React.ReactNode;
  /** The "Chat" row of the side menu, given by the app for the same reason. */
  chatMenuItem?: React.ReactNode;
}) {
  const ready = useSessionReady();
  const user = useSessionStore((s) => s.user);
  const collapsed = useLayoutStore((s) => s.collapsed);
  const router = useRouter();
  useServerPermissions(ready && Boolean(user));

  // A valid cookie but no saved profile (storage cleared) cannot render a menu or check permissions.
  // End the session instead of showing a broken page.
  useEffect(() => {
    if (ready && !user) logout().finally(() => router.replace(LOGIN_PATH));
  }, [ready, user, router]);

  return (
    <div className="min-h-screen">
      <Topbar actions={topbarActions} />
      {/* The sidebar reads the current path, which is request data: it must sit inside Suspense. */}
      <Suspense fallback={null}>
        <Sidebar chatItem={chatMenuItem} />
      </Suspense>
      <main
        className={cn(
          "pt-[var(--header-height)] transition-[margin] duration-200",
          collapsed ? "lg:ml-[var(--sidebar-collapsed-width)]" : "lg:ml-[var(--sidebar-width)]",
        )}
      >
        {/* Always rendered (Next must see the page), but hidden until the saved profile has loaded. */}
        <div className={cn("p-6", !(ready && user) && "invisible")}>
          <Suspense fallback={<Loader />}>
            <RouteGuard>{children}</RouteGuard>
          </Suspense>
        </div>
      </main>
    </div>
  );
}
