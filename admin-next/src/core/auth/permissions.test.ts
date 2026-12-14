import { hasPermission } from "./permissions";

const perms = [
  {
    name: "Product",
    permission: [
      { name: "add", is_checked: true },
      { name: "delete", is_checked: false },
    ],
  },
  { name: "Store" },
];

describe("hasPermission", () => {
  it("is true only for a checked action in an existing module", () => {
    expect(hasPermission(perms, "Product", "add")).toBe(true);
    expect(hasPermission(perms, "Product", "delete")).toBe(false);
    expect(hasPermission(perms, "Product", "edit")).toBe(false);
    expect(hasPermission(perms, "Store", "add")).toBe(false);
    expect(hasPermission(perms, "Missing", "add")).toBe(false);
  });
  it("is false when permissions are missing", () => {
    expect(hasPermission(undefined, "Product", "add")).toBe(false);
    expect(hasPermission(null, "Product", "add")).toBe(false);
  });
});
