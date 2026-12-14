import { MENU } from "./menu.config";
import type { MenuItem } from "./menu.types";
import { getVisibleMenu, type MenuViewer } from "./visibility";

interface Entry {
  /** The paths that belong to the entry (its link and the edit page that has no menu entry of its own). */
  paths: string[];
  /** The top level item it sits in. */
  group: MenuItem;
  link: string;
}

function entriesOf(menu: readonly MenuItem[]): Entry[] {
  const entries: Entry[] = [];
  for (const group of menu) {
    if (group.isTitle || group.isLayout) continue;
    const add = (item: MenuItem) => {
      if (!item.link) return;
      entries.push({
        paths: [item.link, ...(item.sublink ? [item.sublink] : [])],
        group,
        link: item.link,
      });
    };
    add(group);
    group.subItems?.forEach(add);
  }
  return entries;
}

/** The person's own account (profile, password): every panel user may open it, whatever their role holds. */
export const ACCOUNT_PATH = "/account-settings";

/** Pages that change something (edit forms, the inventory manager) need the EDIT action, not just the right to look. */
const CHANGES = /(^|\/)(edit|manage|[a-z-]*-edit|edit-[a-z-]*|manage-[a-z-]*)(\/|$)/;

const covers = (path: string, pathname: string) =>
  pathname === path || pathname.startsWith(`${path.replace(/\/$/, "")}/`);

/**
 * May this user open this page? The menu only hides links, so a page typed into the address bar must be checked too
 * (the server refuses the data either way, but the page should say so instead of showing an empty list).
 *
 * - An admin may open everything.
 * - A page that has a menu entry needs that entry to be visible to the user (the same rule as the sidebar).
 * - An edit page with no entry of its own (`/store/edit-store/5`) needs the EDIT action of its module; a detail page
 *   (`/user-management/vendor-details/5`) needs any visible entry of the module.
 * - A page that belongs to no module is closed to everyone but an admin.
 */
export function isRouteAllowed(
  pathname: string,
  viewer: MenuViewer,
  options: { menu?: readonly MenuItem[]; staging?: boolean } = {},
): boolean {
  if (viewer.user_type === "admin") return true;
  if (covers(ACCOUNT_PATH, pathname)) return viewer.user_type !== "user"; // a customer has no panel
  const menu = options.menu ?? MENU;
  const visible = getVisibleMenu(menu, viewer, options);
  const visibleLinks = new Set(entriesOf(visible).map((e) => e.link));
  const entries = entriesOf(menu);

  const exact = entries
    .flatMap((e) =>
      e.paths.filter((p) => covers(p, pathname)).map((p) => ({ e, length: p.length })),
    )
    .sort((a, b) => b.length - a.length)[0];
  if (exact) return visibleLinks.has(exact.e.link);

  const segment = pathname.split("/")[1];
  const section = entries.filter((e) => e.link.split("/")[1] === segment);
  if (section.length === 0) return false;
  if (!section.some((e) => visibleLinks.has(e.link))) return false;
  if (!CHANGES.test(pathname)) return true;
  const label = section[0].group.label;
  const granted = viewer.permissions?.find((p) => p.name === label && p.is_checked);
  return granted?.permission?.some((a) => a.name === "EDIT" && a.is_checked) ?? false;
}

/** Where a user lands after signing in: the dashboard, or else the first page of the menu they can open. */
export function firstAllowedPath(
  viewer: MenuViewer,
  options: { menu?: readonly MenuItem[] } = {},
): string {
  const dashboard = "/dashboard";
  if (isRouteAllowed(dashboard, viewer, options)) return dashboard;
  const visible = getVisibleMenu(options.menu ?? MENU, viewer);
  for (const item of visible) {
    const link = item.link ?? item.subItems?.find((sub) => sub.link)?.link;
    if (link && isRouteAllowed(link, viewer, options)) return link;
  }
  return dashboard; // nothing else to show: the 403 page explains it
}
