export interface MenuItem {
  label?: string;
  /** Boxicons key from the Angular menu (e.g. "bx-home-circle"). Resolved to a Lucide icon in icons.ts. */
  icon?: string;
  link?: string;
  /** Extra path that should highlight this item (e.g. an edit page that has no menu entry). */
  sublink?: string;
  isTitle?: boolean;
  /** Opens the staff chat drawer instead of navigating (wired in the chat migration). */
  isChatTrigger?: boolean;
  /** Template layout switcher. Hidden in production in Angular, not migrated. */
  isLayout?: boolean;
  /** Top level only. Admins see an item only if true (or when `staging` is on). */
  production?: boolean;
  /** Sub item permission action ("VIEW" | "ADD" | "EDIT" | "DELETE") a non-admin role must hold. */
  permission?: string;
  /** Further actions of the same module a non-admin role must also hold (Send Notification needs VIEW and ADD). */
  alsoRequires?: string[];
  /** User types allowed to see a sub item. Unset means everyone who passes the permission check. */
  visibleFor?: string[];
  subItems?: MenuItem[];
}
