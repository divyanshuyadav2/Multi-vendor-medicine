import { LEGACY_ROUTES, legacyRedirect } from "./legacyRoutes";

describe("legacyRedirect", () => {
  it("redirects the old mixed-case URLs", () => {
    expect(legacyRedirect("/product/product-List")).toBe("/product/product-list");
    expect(legacyRedirect("/user-management/VendordetailsPanama")).toBe(
      "/user-management/vendor-details-panama",
    );
  });
  it("never redirects a new URL (that would be a loop)", () => {
    for (const to of Object.values(LEGACY_ROUTES)) expect(legacyRedirect(to)).toBeUndefined();
    expect(legacyRedirect("/product/product-list")).toBeUndefined();
  });
  it("ignores inherited object keys", () => {
    expect(legacyRedirect("/constructor")).toBeUndefined();
    expect(legacyRedirect("toString")).toBeUndefined();
  });
});
