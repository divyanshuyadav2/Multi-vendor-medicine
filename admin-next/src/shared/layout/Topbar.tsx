"use client";

import { Menu } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { HOME_PATH } from "@/core/auth";
import { ThemeToggle } from "@/core/theme/ThemeToggle";
import { CountrySwitcher } from "./CountrySwitcher";
import { FullscreenButton } from "./FullscreenButton";
import { useLayoutStore } from "./layoutStore";
import { UserMenu } from "./UserMenu";
import { cn } from "@/shared/utils/cn";

/** `actions` are extra buttons for the right side (the app puts the chat button there). */
export function Topbar({ actions }: { actions?: React.ReactNode }) {
  const { collapsed, toggleCollapsed, setMobileOpen, mobileOpen } = useLayoutStore();

  return (
    <header className="fixed inset-x-0 top-0 z-50 flex h-[var(--header-height)] items-center border-b border-border bg-header shadow-card">
      {/* The dark block above the sidebar holds the logo and the menu button (the logo has a white wordmark, so it always sits on the sidebar color, as in Angular). Collapsed, the logo becomes its feather (as in the Angular admin) and the button sits next to it. */}
      <div
        className={cn(
          "flex h-full shrink-0 items-center gap-1 bg-sidebar transition-[width] duration-200 lg:overflow-hidden",
          collapsed
            ? "lg:w-[var(--sidebar-collapsed-width)] lg:justify-start lg:gap-0 lg:pl-1"
            : "lg:w-[var(--sidebar-width)] lg:justify-between",
        )}
      >
        <Link
          href={HOME_PATH}
          className={cn(
            "shrink-0 pl-5 pr-2",
            collapsed ? "lg:p-0" : "lg:flex lg:flex-1 lg:justify-center lg:px-0",
          )}
        >
          <Image
            src="/images/curemedz-logo.png"
            alt="Curemedz"
            width={150}
            height={39}
            priority
            className={cn("h-9 w-auto max-w-none rounded bg-white px-2 py-0.5", collapsed && "lg:hidden")}
          />
          {/* Collapsed: only the Curemedz icon. */}
          <Image
            src="/images/curemedz-icon.png"
            alt=""
            width={32}
            height={32}
            aria-hidden
            className={cn("hidden h-auto w-8 rounded", collapsed && "lg:block")}
          />
        </Link>
        <button
          type="button"
          aria-label="Toggle menu"
          onClick={() =>
            window.matchMedia("(min-width: 1024px)").matches
              ? toggleCollapsed()
              : setMobileOpen(!mobileOpen)
          }
          className={cn(
            "mr-3 inline-flex size-10 shrink-0 items-center justify-center rounded-md text-sidebar-foreground hover:bg-white/10 hover:text-sidebar-active focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
            collapsed ? "lg:mr-0 lg:size-8" : "lg:mr-3",
          )}
        >
          <Menu className="size-5" />
        </button>
      </div>
      <div className="ml-auto flex items-center gap-1 pr-4">
        <CountrySwitcher />
        {actions}
        <FullscreenButton />
        <ThemeToggle />
        <UserMenu />
      </div>
    </header>
  );
}
