import type { MenuItem } from "./menu.types";

const matches = (pathname: string, path?: string) =>
  !!path && (pathname === path || pathname.startsWith(`${path}/`));

export const isItemActive = (pathname: string, item: MenuItem) =>
  matches(pathname, item.link) || matches(pathname, item.sublink);

/** True when the item, or any item under it, is the current page (keeps the right group open). */
export const hasActiveDescendant = (pathname: string, item: MenuItem): boolean =>
  isItemActive(pathname, item) || !!item.subItems?.some((s) => hasActiveDescendant(pathname, s));
