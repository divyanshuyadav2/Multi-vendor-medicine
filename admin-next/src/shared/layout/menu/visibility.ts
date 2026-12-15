import type { ModulePermission } from "@/core/auth/types";
import type { MenuItem } from "./menu.types";

export interface MenuViewer {
  user_type: string;
  permissions: ModulePermission[];
}

/**
 * Which menu entries a user sees. Ported from Angular `sidebar.component.html`, which has two branches:
 *
 * ADMIN: top-level items need `production` (or staging mode). Sub items are shown as-is.
 *
 * EVERYONE ELSE: a top-level item appears only when the user holds a permission module with the same
 * name as the item label AND that module's `is_checked` is true. `production` is ignored (this is why
 * vendors can see "Account Info" while admins cannot). A sub item additionally needs a checked action
 * in that module equal to the sub item's `permission`, must pass `visibleFor`, and "Vendors List" is
 * hidden from vendors.
 *
 * One deliberate difference: a group whose sub items are all filtered out is hidden, where Angular
 * shows an empty group header.
 */
export function getVisibleMenu(
  menu: readonly MenuItem[],
  viewer: MenuViewer,
  options: { staging?: boolean } = {},
): MenuItem[] {
  return viewer.user_type === "admin"
    ? menu.filter((item) => item.production || options.staging)
    : forRestrictedUser(menu, viewer);
}

function forRestrictedUser(menu: readonly MenuItem[], viewer: MenuViewer): MenuItem[] {
  const result: MenuItem[] = [];
  for (const item of menu) {
    if (item.isLayout) continue;
    const entry = viewer.permissions?.find(
      (p) =>
        (p.name === item.label || (item.label === "Packing" && p.name === "Product Attribute")) &&
        p.is_checked,
    );
    if (!entry) continue;

    if (item.isTitle || !item.subItems?.length) {
      result.push(item);
      continue;
    }
    const subItems = item.subItems.filter((sub) => canSeeSubItem(sub, entry, viewer));
    if (subItems.length) result.push({ ...item, subItems });
  }
  return result;
}

function canSeeSubItem(sub: MenuItem, entry: ModulePermission, viewer: MenuViewer): boolean {
  const holds = (action: string | undefined) =>
    entry.permission?.some((a) => a.name === action && a.is_checked) ?? false;
  const granted = holds(sub.permission) && (sub.alsoRequires ?? []).every(holds);
  if (!granted) return false;
  if (
    (sub.label === "Vendors List" || sub.label === "Retailers List") &&
    viewer.user_type === "vendor"
  )
    return false;
  return !sub.visibleFor || sub.visibleFor.includes(viewer.user_type);
}
