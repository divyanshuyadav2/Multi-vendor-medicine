import { http } from "@/core/auth";

export const MENU_CATEGORIES_KEY = "menu-categories";

/** The two storefront menus an admin picks categories for. `type` is what the API calls them (0 and 1). */
export const MENUS = {
  dropdown: {
    title: "Dropdown Category",
    heading: "Select categories for displaying in dropdown menu",
    type: 0,
    list: "dropdown_category",
  },
  sidebar: {
    title: "Sidebar Category",
    heading: "Select categories for displaying in side nav bar",
    type: 1,
    list: "sidebar_category",
  },
} as const;
export type MenuKind = keyof typeof MENUS;

export interface MenuCategory {
  id: number;
  name: string;
  shown: boolean;
}

interface RawCategory {
  category_id?: number;
  id?: number;
  category_name: string;
  check: boolean;
}

interface Envelope {
  status: boolean;
  message?: string;
}

/** The top-level categories of the country, each with whether the menu shows it. */
export async function fetchMenuCategories(
  kind: MenuKind,
  signal?: AbortSignal,
): Promise<MenuCategory[]> {
  const res = await http.post<{ records?: RawCategory[] }>(MENUS[kind].list, {}, { signal });
  return (res.records ?? []).map((r) => ({
    id: Number(r.category_id ?? r.id),
    name: r.category_name,
    shown: r.check,
  }));
}

export const saveMenuCategories = ({ kind, ids }: { kind: MenuKind; ids: number[] }) =>
  http.post<Envelope>("create_update_sidebar_category", {
    category_id: ids.join(","),
    type: String(MENUS[kind].type),
  });
