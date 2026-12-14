"use client";

import { useT } from "@/core/i18n";
import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Fragment, useMemo, useState } from "react";
import { useSessionStore } from "@/core/auth";
import { cn } from "@/shared/utils/cn";
import { hasActiveDescendant, isItemActive } from "./menu/active";
import { MENU } from "./menu/menu.config";
import { MenuIcon } from "./menu/icons";
import type { MenuItem } from "./menu/menu.types";
import { getVisibleMenu } from "./menu/visibility";
import { useLayoutStore } from "./layoutStore";

const titleCase = (s = "") =>
  s.replace(/\w\S*/g, (w) => w[0].toUpperCase() + w.slice(1).toLowerCase());

export function Sidebar({
  staging = false,
  chatItem,
}: {
  staging?: boolean;
  /** The "Chat" row, given by the app (it opens the chat window, and shared code cannot import features). */
  chatItem?: React.ReactNode;
}) {
  const pathname = usePathname();
  const user = useSessionStore((s) => s.user);
  const { collapsed, mobileOpen, setMobileOpen } = useLayoutStore();

  // The Chat row is the app's (`chatItem`): it opens the chat window and hides itself for someone who may not chat.
  const items = useMemo(
    () => (user ? getVisibleMenu(MENU, user, { staging }) : []),
    [user, staging],
  );

  return (
    <>
      {mobileOpen && (
        <button
          aria-label="Close menu"
          className="fixed inset-0 z-30 bg-black/50 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}
      <aside
        aria-label="Main navigation"
        className={cn(
          "hover-scrollbar fixed bottom-0 left-0 top-[var(--header-height)] z-40 overflow-y-auto bg-sidebar text-sidebar-foreground transition-[width,transform] duration-200",
          "w-[var(--sidebar-width)]",
          collapsed && "lg:w-[var(--sidebar-collapsed-width)]",
          mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0",
        )}
      >
        <nav className="py-3">
          <ul>
            {items.map((item) =>
              item.isChatTrigger ? (
                <Fragment key={item.label}>{chatItem}</Fragment>
              ) : (
                <TopLevelItem
                  key={item.label}
                  item={item}
                  pathname={pathname}
                  collapsed={collapsed}
                />
              ),
            )}
          </ul>
        </nav>
      </aside>
    </>
  );
}

function TopLevelItem({
  item,
  pathname,
  collapsed,
}: {
  item: MenuItem;
  pathname: string;
  collapsed: boolean;
}) {
  const t = useT();
  const [toggled, setToggled] = useState<boolean | null>(null);
  const toggleCollapsed = useLayoutStore((s) => s.toggleCollapsed);

  if (item.isTitle) {
    return (
      <li
        className={cn(
          "px-5 pb-1 pt-4 text-xs font-semibold uppercase tracking-wider text-sidebar-muted",
          collapsed && "lg:hidden",
        )}
      >
        {t(item.label ?? "")}
      </li>
    );
  }

  const label = t(titleCase(item.label));
  const row =
    "group flex items-center gap-3 px-5 py-2.5 text-sm transition-colors hover:text-sidebar-active";
  // Icons are dimmer than the label until the row is hovered or open (as in the Angular admin).
  const icon =
    "size-[18px] shrink-0 text-sidebar-icon transition-colors group-hover:text-sidebar-active";

  if (!item.subItems?.length) {
    const active = isItemActive(pathname, item);
    return (
      <li>
        <Link
          href={item.link ?? "#"}
          title={collapsed ? label : undefined}
          aria-current={active ? "page" : undefined}
          className={cn(row, active && "text-sidebar-active")}
        >
          <MenuIcon name={item.icon} className={cn(icon, active && "text-sidebar-active")} />
          <span className={cn(collapsed && "lg:hidden")}>{label}</span>
        </Link>
      </li>
    );
  }

  const open = toggled ?? hasActiveDescendant(pathname, item);
  const expanded = open && !collapsed;
  return (
    <li>
      <button
        type="button"
        aria-expanded={expanded}
        title={collapsed ? label : undefined}
        onClick={() => (collapsed ? toggleCollapsed() : setToggled(!open))}
        className={cn(row, "w-full", open && "text-sidebar-active")}
      >
        <MenuIcon name={item.icon} className={cn(icon, open && "text-sidebar-active")} />
        <span className={cn("flex-1 text-left", collapsed && "lg:hidden")}>{label}</span>
        <ChevronDown
          className={cn(
            "size-4 transition-transform",
            expanded && "rotate-180",
            collapsed && "lg:hidden",
          )}
          aria-hidden
        />
      </button>
      {/* Always mounted so the height can glide (the old admin's `height .35s ease`); `inert` keeps a closed list out of
          the tab order and away from screen readers. */}
      <div
        className={cn(
          "grid transition-[grid-template-rows] duration-[350ms] ease-in-out motion-reduce:transition-none",
          expanded ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
        )}
        inert={!expanded}
      >
        <ul className="min-h-0 overflow-hidden after:block after:h-1 after:content-['']">
          {item.subItems.map((sub) => (
            <SubItem key={`${sub.label}-${sub.link}`} item={sub} pathname={pathname} />
          ))}
        </ul>
      </div>
    </li>
  );
}

function SubItem({ item, pathname }: { item: MenuItem; pathname: string }) {
  const t = useT();
  const active = isItemActive(pathname, item);
  return (
    <li>
      <Link
        href={item.link ?? "#"}
        aria-current={active ? "page" : undefined}
        className={cn(
          "block py-2 pl-[3.25rem] pr-5 text-[0.8125rem] text-sidebar-muted transition-colors hover:text-sidebar-active",
          active && "text-sidebar-active",
        )}
      >
        {t(item.label ?? "")}
      </Link>
    </li>
  );
}
