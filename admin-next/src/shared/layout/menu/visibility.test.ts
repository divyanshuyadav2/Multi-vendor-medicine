import { MENU } from "./menu.config";
import type { MenuItem } from "./menu.types";
import { getVisibleMenu } from "./visibility";

const labels = (items: MenuItem[]) => items.map((i) => i.label);
const subLabels = (items: MenuItem[], group: string) =>
  items.find((i) => i.label === group)?.subItems?.map((s) => s.label);

const productModule = (extra = {}) => ({
  name: "Product",
  is_checked: true,
  permission: [
    { name: "VIEW", is_checked: true },
    { name: "ADD", is_checked: false },
  ],
  ...extra,
});

describe("admin menu", () => {
  const admin = { user_type: "admin", permissions: [] };

  it("shows only production items (template sections are hidden, as in Angular)", () => {
    const visible = getVisibleMenu(MENU, admin);
    expect(visible.every((i) => i.production)).toBe(true);
    expect(labels(visible)).toContain("Product");
    expect(labels(visible)).not.toContain("Ecommerce");
    expect(labels(visible)).not.toContain("Account Info");
    expect(labels(visible)).not.toContain("Sub Admin"); // switched off for now
    expect(labels(visible)).toContain("Notification Management");
    expect(labels(visible)).toHaveLength(17); // includes the Report and Notification Management groups
  });

  it("puts Chat right after Category Management", () => {
    const names = labels(getVisibleMenu(MENU, admin)).map((l) => (l ?? "").trim());
    expect(names[names.indexOf("Category Management") + 1]).toBe("Chat");
  });

  it("shows everything with staging on", () => {
    expect(getVisibleMenu(MENU, admin, { staging: true })).toHaveLength(MENU.length);
  });

  it("does not apply visibleFor to admin sub items (Angular only checks it for others)", () => {
    expect(subLabels(getVisibleMenu(MENU, admin), "Role management")).toContain(
      "Retailer Role Assign",
    );
  });
});

describe("restricted users", () => {
  it("shows nothing without permissions", () => {
    expect(getVisibleMenu(MENU, { user_type: "staff", permissions: [] })).toEqual([]);
  });

  it("requires the module to be checked, and ignores `production` (vendors see Account Info)", () => {
    const viewer = {
      user_type: "vendor",
      permissions: [
        { name: "Account Info", is_checked: true },
        { name: "Store", is_checked: false },
      ],
    };
    expect(labels(getVisibleMenu(MENU, viewer))).toEqual(["Account Info"]);
  });

  it("shows only sub items whose action is checked", () => {
    const viewer = { user_type: "staff", permissions: [productModule()] };
    expect(subLabels(getVisibleMenu(MENU, viewer), "Product")).toEqual([
      "Medicines List",
      "Divisions",
      "Salts",
    ]);
  });

  it("hides a group when none of its sub items are allowed", () => {
    const viewer = {
      user_type: "staff",
      permissions: [productModule({ permission: [{ name: "VIEW", is_checked: false }] })],
    };
    expect(labels(getVisibleMenu(MENU, viewer))).not.toContain("Product");
  });

  it("applies visibleFor and hides Retailers List from vendors", () => {
    const perms = [
      {
        name: "User Management",
        is_checked: true,
        permission: [{ name: "VIEW", is_checked: true }],
      },
    ];
    const staff = getVisibleMenu(MENU, { user_type: "staff", permissions: perms });
    expect(subLabels(staff, "User Management")).toEqual(["Patients List"]); // Retailers List is admin-only
    const admin = getVisibleMenu(MENU, { user_type: "admin", permissions: [] });
    expect(subLabels(admin, "User Management")).toContain("Retailers List");
  });
});

describe("Payment History (membership billing)", () => {
  const perms = [
    { name: "Subscriptions", is_checked: true, permission: [{ name: "VIEW", is_checked: true }] },
  ];
  const sees = (user_type: string) =>
    subLabels(getVisibleMenu(MENU, { user_type, permissions: perms }), "Subscriptions");

  it("is for vendors and their staff who hold the permission, not for admins", () => {
    expect(sees("vendor")).toEqual(["Payment History"]);
    expect(sees("staff")).toEqual(["Payment History"]);
    expect(sees("sub_admin")).toBeUndefined();
    expect(labels(getVisibleMenu(MENU, { user_type: "admin", permissions: [] }))).not.toContain(
      "Subscriptions",
    );
  });
});

describe("menu config", () => {
  it("has no double slashes in any link", () => {
    const all = JSON.stringify(MENU);
    expect(all).not.toMatch(/"\/[^"]*\/\/[^"]*"/);
  });
});
