import { LEGACY_BACK_TARGETS, resolveBackHref } from "./backTargets";

describe("resolveBackHref", () => {
  it("uses the parent breadcrumb's href when given", () => {
    expect(
      resolveBackHref([
        { label: "Product", href: "/product/product-list" },
        { label: "Add", active: true },
      ]),
    ).toBe("/product/product-list");
  });
  it("falls back to Angular's label mapping, case-insensitively", () => {
    expect(
      resolveBackHref([{ label: "Attribute" }, { label: "Add Attribute", active: true }]),
    ).toBe("/attribute/attribute-list");
    expect(resolveBackHref([{ label: "ROLE MANAGEMENT" }, { label: "Create" }])).toBe(
      "/role-management/role-list",
    );
  });
  it("is undefined (browser back) for unknown labels, a single crumb, or none", () => {
    expect(resolveBackHref([{ label: "Whatever" }, { label: "Page" }])).toBeUndefined();
    expect(resolveBackHref([{ label: "Only" }])).toBeUndefined();
    expect(resolveBackHref()).toBeUndefined();
  });
  it("covers every mapping Angular had (11)", () => {
    expect(Object.keys(LEGACY_BACK_TARGETS)).toHaveLength(11);
  });
});
