import { discountProblem, EMPTY_PRODUCT, isPercent, productSchema, minimumProblem } from "./productSchema";

const valid = {
  ...EMPTY_PRODUCT,
  store_id: "1",
  product_name: "Phone",
  product_sku: "S1",
  price: "10",
  quantity: "1",
  total_quantity: "1",
  meta_title: "t",
  meta_description: "d",
  description: "x",
  specification: "y",
  images: [{ image_name: "a.png", dir_name: "uploads", url: "http://x/a.png" }],
};

describe("productSchema", () => {
  it("accepts a complete product", () => {
    expect(productSchema.safeParse(valid).success).toBe(true);
  });
  it("asks for what Angular asked for", () => {
    const messages = productSchema.safeParse(EMPTY_PRODUCT).error!.issues.map((i) => i.message);
    expect(messages).toEqual(
      expect.arrayContaining([
        "Store is required",
        "Product name is required",
        "Price is required",
        "Please upload product images",
      ]),
    );
  });
  it("needs a price and quantities of at least 1", () => {
    const result = productSchema.safeParse({ ...valid, price: "0", quantity: "0" });
    expect(result.error!.issues.map((i) => i.message)).toEqual(
      expect.arrayContaining(["Price must be at least 1", "Minimum order quantity must be at least 1"]),
    );
  });
  it("limits the description to 2000 characters", () => {
    expect(productSchema.safeParse({ ...valid, description: "a".repeat(2001) }).success).toBe(
      false,
    );
  });
});

describe("discountProblem", () => {
  const base = { discount: "", price: "100", percent: true, hasType: true };
  it("allows no discount, and a discount without a type", () => {
    expect(discountProblem(base)).toBeNull();
    expect(discountProblem({ ...base, discount: "500", hasType: false })).toBeNull();
  });
  it("caps a percentage at 100", () => {
    expect(discountProblem({ ...base, discount: "101" })).toMatch(/100%/);
    expect(discountProblem({ ...base, discount: "100" })).toBeNull();
  });
  it("keeps a fixed discount below the price", () => {
    expect(discountProblem({ ...base, percent: false, discount: "100" })).toMatch(
      /less than the price/,
    );
    expect(discountProblem({ ...base, percent: false, discount: "99" })).toBeNull();
  });
});

describe("isPercent", () => {
  it("knows the percent type in both languages", () => {
    expect(isPercent("Percent")).toBe(true);
    expect(isPercent("Por ciento")).toBe(true);
    expect(isPercent("Fix")).toBe(false);
    expect(isPercent(undefined)).toBe(false);
  });
});

describe("minimumProblem", () => {
  it("refuses a minimum order above the stock", () => {
    expect(minimumProblem("10", "5")).toBe("Minimum order quantity cannot be more than the total stock");
    expect(minimumProblem("5", "5")).toBeNull();
    expect(minimumProblem("1", "")).toBeNull();
  });
});
