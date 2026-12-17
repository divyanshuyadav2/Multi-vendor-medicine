import { buildProductPayload } from "./productPayload";
import { EMPTY_PRODUCT } from "./productSchema";

describe("buildProductPayload", () => {
  const full = {
    ...EMPTY_PRODUCT,
    store_id: "3",
    product_name: "Phone",
    price: "99.5",
    quantity: "2",
    total_quantity: "5",
    keywords: " a, b ,, ",
    discount_type: "1",
    discount: "10",
    images: [
      { image_name: "a.png", dir_name: "uploads", url: "u1" },
      { image_name: "b.png", dir_name: "store_documents", url: "u2" },
    ],
    category: { id: 7, name: "Phones", path: ["Phones"] },
  };

  it("turns the form into the API's field names and numbers", () => {
    const p = buildProductPayload(full, { 4: [10, 11] });
    expect(p).toMatchObject({
      store_id: 3,
      category_id: 7,
      price: "99.5",
      quantity: 2,
      total_quantity: 5,
      discount_type: 1,
      discount: 10,
      product_keyword: ["a", "b"],
      featured_image_name: "a.png",
      featured_dir_name: "uploads",
    });
    expect(p.image_name).toEqual([
      { image_name: "a.png", dir_name: "uploads" },
      { image_name: "b.png", dir_name: "store_documents" },
    ]);
    expect(p.product_attribute).toEqual([
      { attribute_id: 4, attribute_value_id: 10 },
      { attribute_id: 4, attribute_value_id: 11 },
    ]);
  });

  it("keeps empty numbers empty for a half filled draft", () => {
    const p = buildProductPayload({ ...EMPTY_PRODUCT, store_id: "3", product_name: "Draft" }, {});
    expect(p).toMatchObject({
      category_id: "",
      quantity: 1, // a new product starts with a minimum order of 1
      total_quantity: "",
      discount: "",
      featured_image_name: "",
    });
    expect(p.product_attribute).toEqual([]);
  });

  it("sends the product id when one is known", () => {
    expect(buildProductPayload(full, {}, { productId: 9 })).toMatchObject({ product_id: 9 });
    expect(buildProductPayload(full, {})).not.toHaveProperty("product_id");
  });
});
