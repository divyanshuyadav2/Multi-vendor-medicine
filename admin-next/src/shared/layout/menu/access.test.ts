import { firstAllowedPath, isRouteAllowed } from "./access";

const section = (name: string, ...actions: string[]) => ({
  name,
  is_checked: true,
  permission: actions.map((a) => ({ name: a, is_checked: true })),
});
const staff = (...modules: ReturnType<typeof section>[]) => ({
  user_type: "staff",
  permissions: modules,
});

describe("isRouteAllowed", () => {
  it("lets an admin open everything", () => {
    expect(
      isRouteAllowed("/custom-mail/custom-mail", { user_type: "admin", permissions: [] }),
    ).toBe(true);
  });

  it("closes a page whose menu entry the user cannot see, even when the address is typed in", () => {
    const viewer = staff(section("Store", "VIEW"), section("Role management", "VIEW"));
    expect(isRouteAllowed("/custom-mail/custom-mail", viewer)).toBe(false);
    expect(isRouteAllowed("/custom-mail/mail-template", viewer)).toBe(false);
  });

  it("opens a page whose menu entry the user can see", () => {
    expect(
      isRouteAllowed("/custom-mail/custom-mail", staff(section("Mail Management", "VIEW"))),
    ).toBe(true);
  });

  it("needs the action the entry asks for (Create Role needs ADD)", () => {
    const viewOnly = staff(section("Role management", "VIEW"));
    expect(isRouteAllowed("/role-management/role-list", viewOnly)).toBe(true);
    expect(isRouteAllowed("/role-management/create-role", viewOnly)).toBe(false);
    expect(
      isRouteAllowed(
        "/role-management/create-role",
        staff(section("Role management", "VIEW", "ADD")),
      ),
    ).toBe(true);
  });

  it("needs the EDIT action for an edit page that has no entry of its own", () => {
    const edit = (...a: string[]) => staff(section("Store", ...a));
    expect(isRouteAllowed("/store/edit-store/5", edit("VIEW"))).toBe(false);
    expect(isRouteAllowed("/store/edit-store/5", edit("VIEW", "EDIT"))).toBe(true);
    expect(
      isRouteAllowed("/store/edit-store/5", staff(section("Mail Management", "VIEW", "EDIT"))),
    ).toBe(false);
    expect(
      isRouteAllowed("/user-management/user-edit/5", staff(section("User Management", "VIEW"))),
    ).toBe(false);
    expect(isRouteAllowed("/product/manage-inventory/5", staff(section("Product", "VIEW")))).toBe(
      false,
    );
    expect(
      isRouteAllowed("/product/manage-inventory/5", staff(section("Product", "VIEW", "EDIT"))),
    ).toBe(true);
  });

  it("opens a detail page when the section has a visible entry", () => {
    expect(
      isRouteAllowed(
        "/user-management/vendor-details/5",
        staff(section("User Management", "VIEW")),
      ),
    ).toBe(true);
  });

  it("closes a page that belongs to no section", () => {
    expect(isRouteAllowed("/somewhere-else", staff(section("Store", "VIEW")))).toBe(false);
  });

  it("needs the Dashboard section for the dashboard", () => {
    expect(isRouteAllowed("/dashboard", staff(section("Store", "VIEW")))).toBe(false);
    expect(isRouteAllowed("/dashboard", staff(section("Dashboard", "VIEW")))).toBe(true);
  });
});

describe("firstAllowedPath", () => {
  it("is the dashboard when the user may open it", () => {
    expect(firstAllowedPath(staff(section("Dashboard", "VIEW"), section("Store", "VIEW")))).toBe(
      "/dashboard",
    );
  });

  it("is the first page of the menu the user can open when there is no dashboard for them", () => {
    const path = firstAllowedPath(staff(section("Store", "VIEW")));
    expect(path.startsWith("/store/")).toBe(true);
    expect(isRouteAllowed(path, staff(section("Store", "VIEW")))).toBe(true);
  });

  it("is the dashboard (and its 403 page) when the user has nothing at all", () => {
    expect(firstAllowedPath(staff())).toBe("/dashboard");
  });
});
