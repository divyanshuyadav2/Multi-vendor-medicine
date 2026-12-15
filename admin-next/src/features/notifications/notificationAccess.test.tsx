import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useSessionStore, type SessionUser } from "@/core/auth";
import { isRouteAllowed } from "@/shared/layout/menu/access";
import { MENU } from "@/shared/layout/menu/menu.config";
import { getVisibleMenu } from "@/shared/layout/menu/visibility";
import { RouteGuard } from "@/shared/layout/RouteGuard";

const nav = vi.hoisted(() => ({ pathname: "/" }));
vi.mock("next/navigation", () => ({ usePathname: () => nav.pathname }));

const GROUP = "Notification Management";
const SEND = "/notification-management/send-notification";
const SENT = "/notification-management/sent-notifications";

const notificationModule = (...actions: string[]) => ({
  name: GROUP,
  is_checked: true,
  permission: ["VIEW", "ADD", "DELETE"].map((name) => ({
    name,
    is_checked: actions.includes(name),
  })),
});

const admin = { user_type: "admin", permissions: [] };
const vendor = { user_type: "vendor", permissions: [notificationModule("VIEW", "ADD", "DELETE")] };
const viewOnlyVendor = { user_type: "vendor", permissions: [notificationModule("VIEW")] };
const subAdmin = {
  user_type: "sub_admin",
  permissions: [notificationModule("VIEW", "ADD", "DELETE")],
};
const subAdminWithout = { user_type: "sub_admin", permissions: [] };
const staffWithout = {
  user_type: "staff",
  permissions: [
    { name: "Store", is_checked: true, permission: [{ name: "VIEW", is_checked: true }] },
  ],
};
const staffUnchecked = {
  user_type: "staff",
  permissions: [{ ...notificationModule("VIEW", "ADD", "DELETE"), is_checked: false }],
};

const pagesOf = (viewer: { user_type: string; permissions: unknown[] }) =>
  getVisibleMenu(MENU, viewer as Parameters<typeof getVisibleMenu>[1])
    .find((i) => i.label === GROUP)
    ?.subItems?.map((s) => s.label);

describe("Notification Management menu", () => {
  it("shows both pages to an admin", () => {
    expect(pagesOf(admin)).toEqual(["Send Notification", "Sent Notifications"]);
  });

  it("shows both pages to a vendor whose role holds the module", () => {
    expect(pagesOf(vendor)).toEqual(["Send Notification", "Sent Notifications"]);
  });

  it("hides Send from a role without ADD (and Send needs VIEW as well)", () => {
    expect(pagesOf(viewOnlyVendor)).toEqual(["Sent Notifications"]);
    const addOnly = { user_type: "vendor", permissions: [notificationModule("ADD")] };
    expect(pagesOf(addOnly)).toBeUndefined();
  });

  it("shows both pages to a sub admin whose role holds the module, and none without it", () => {
    expect(pagesOf(subAdmin)).toEqual(["Send Notification", "Sent Notifications"]);
    expect(pagesOf(subAdminWithout)).toBeUndefined();
  });

  it("hides the whole group from staff without the module, or with it switched off", () => {
    expect(pagesOf(staffWithout)).toBeUndefined();
    expect(pagesOf(staffUnchecked)).toBeUndefined();
  });
});

describe("Notification Management pages (the check the proxy and the route guard share)", () => {
  it("opens both pages to an admin and to a vendor with the module", () => {
    for (const viewer of [admin, vendor]) {
      expect(isRouteAllowed(SEND, viewer)).toBe(true);
      expect(isRouteAllowed(SENT, viewer)).toBe(true);
    }
  });

  it("opens both pages to a sub admin with the module, and closes them without it", () => {
    expect(isRouteAllowed(SEND, subAdmin)).toBe(true);
    expect(isRouteAllowed(SENT, subAdmin)).toBe(true);
    expect(isRouteAllowed(SEND, subAdminWithout)).toBe(false);
    expect(isRouteAllowed(SENT, subAdminWithout)).toBe(false);
  });

  it("closes Send without ADD, and both pages to staff without the module", () => {
    expect(isRouteAllowed(SEND, viewOnlyVendor)).toBe(false);
    expect(isRouteAllowed(SENT, viewOnlyVendor)).toBe(true);
    for (const viewer of [staffWithout, staffUnchecked]) {
      expect(isRouteAllowed(SEND, viewer)).toBe(false);
      expect(isRouteAllowed(SENT, viewer)).toBe(false);
    }
  });
});

describe("RouteGuard on the notification pages", () => {
  const signIn = (viewer: { user_type: string; permissions: unknown[] }) =>
    useSessionStore.setState({
      user: {
        user_id: 1,
        first_name: "A",
        last_name: "B",
        email: "a@example.com",
        country_id: 1,
        role: 1,
        ...viewer,
      } as SessionUser,
    });
  const guarded = (path: string) => {
    nav.pathname = path;
    return render(
      <RouteGuard>
        <p>page content</p>
      </RouteGuard>,
    );
  };

  beforeEach(() => useSessionStore.setState({ user: null }));

  it("lets an admin, a sub admin and a vendor with the module in", () => {
    for (const viewer of [admin, subAdmin, vendor]) {
      signIn(viewer);
      const view = guarded(SEND);
      expect(screen.getByText("page content"), viewer.user_type).toBeInTheDocument();
      view.unmount();
    }
  });

  it("shows the access denied page to staff without the module", () => {
    signIn(staffWithout);
    guarded(SENT);
    expect(screen.queryByText("page content")).not.toBeInTheDocument();
    expect(screen.getByText("You do not have access to this page")).toBeInTheDocument();
  });

  it("shows the access denied page on Send to a vendor who may only view", () => {
    signIn(viewOnlyVendor);
    guarded(SEND);
    expect(screen.getByText("You do not have access to this page")).toBeInTheDocument();
  });
});
