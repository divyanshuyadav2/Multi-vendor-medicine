"use client";

import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";

/**
 * "Skip Translation for List Values": a list marked here shows its values (names and so on) as they are saved, in
 * every language. A list switched off has its plain-text values looked up in the language's dictionary as well
 * (a status such as "Active"). The page's own labels always translate. Every list starts as skipped, as in the old
 * admin, and the choice is kept in this browser.
 */
export interface SkipPage {
  key: string;
  label: string;
  /** The list's page; a path below it (`/product/product-list/2`) counts too. */
  path: string;
}

export const SKIP_PAGES: readonly SkipPage[] = [
  { key: "role-list", label: "Role List", path: "/role-management/role-list" },
  { key: "customer-list", label: "Customer List", path: "/user-management/user-list" },
  { key: "vendor-list", label: "Vendor List", path: "/user-management/supplier-list" },
  { key: "product-list", label: "Product List", path: "/product/product-list" },
  { key: "attribute-list", label: "Attribute List", path: "/attribute/attribute-list" },
  { key: "store-list", label: "Store List", path: "/store/store-list" },
  { key: "staff-member-list", label: "Staff Member List", path: "/staff-member/staff-member-list" },
  { key: "category-list", label: "Category List", path: "/category/category-list" },
  { key: "promo-code-list", label: "Promo Code List", path: "/promocode/promocode-list" },
  { key: "order-list", label: "Order List", path: "/order-management/orders" },
  {
    key: "payment-methods-list",
    label: "Payment Methods List",
    path: "/payment-methods/savecards",
  },
];

export const SKIP_STORAGE_KEY = "skip_list_translate_prefs";
const CHANGED = "skip-translate-changed";

export type SkipPrefs = Record<string, boolean>;

/** A list is skipped unless it was switched off. */
export const isSkipped = (prefs: SkipPrefs, key: string) => prefs[key] !== false;

export function readPrefs(raw: string | null): SkipPrefs {
  try {
    const parsed: unknown = raw ? JSON.parse(raw) : {};
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) return {};
    return Object.fromEntries(
      Object.entries(parsed).filter(([, v]) => typeof v === "boolean"),
    ) as SkipPrefs;
  } catch {
    return {};
  }
}

export const skipKeyOf = (pathname: string | null): string | null =>
  pathname
    ? (SKIP_PAGES.find((p) => pathname === p.path || pathname.startsWith(`${p.path}/`))?.key ??
      null)
    : null;

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGED, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CHANGED, onChange);
    window.removeEventListener("storage", onChange);
  };
}

/** The saved choices. The raw text is the snapshot (a new object every time would redraw without end). */
export function useSkipPrefs(): SkipPrefs {
  const raw = useSyncExternalStore(
    subscribe,
    () => window.localStorage.getItem(SKIP_STORAGE_KEY),
    () => null,
  );
  return readPrefs(raw);
}

export function saveSkipPrefs(prefs: SkipPrefs): void {
  window.localStorage.setItem(SKIP_STORAGE_KEY, JSON.stringify(prefs));
  window.dispatchEvent(new Event(CHANGED));
}

export const setAllSkipped = (on: boolean) =>
  saveSkipPrefs(Object.fromEntries(SKIP_PAGES.map((p) => [p.key, on])));

/** Whether the list on this page keeps its values as saved (true for a page that has no entry). */
export function useKeepListValues(): boolean {
  const key = skipKeyOf(usePathname());
  const prefs = useSkipPrefs();
  return key === null || isSkipped(prefs, key);
}
