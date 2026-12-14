import { hasActiveDescendant, isItemActive } from "./active";

describe("menu active state", () => {
  const item = {
    label: "Create Role",
    link: "/role-management/create-role",
    sublink: "/role-management/edit-role",
  };

  it("matches exact link, nested paths and sublink (edit pages)", () => {
    expect(isItemActive("/role-management/create-role", item)).toBe(true);
    expect(isItemActive("/role-management/edit-role/5", item)).toBe(true);
    expect(isItemActive("/role-management/create-role-x", item)).toBe(false);
  });

  it("opens a group that contains the current page", () => {
    const group = { label: "Role management", subItems: [item] };
    expect(hasActiveDescendant("/role-management/edit-role/5", group)).toBe(true);
    expect(hasActiveDescendant("/product/product-List", group)).toBe(false);
  });
});
