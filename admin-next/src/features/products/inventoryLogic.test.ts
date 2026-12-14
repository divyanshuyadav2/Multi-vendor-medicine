import {
  comboLabel,
  isInvalid,
  isStarted,
  toLine,
  toPayload,
  type InventoryLine,
} from "./inventoryLogic";

const line = (over: Partial<InventoryLine> = {}): InventoryLine => ({
  id: null,
  attributes: [
    { attribute_id: 1, attribute_name: "Size", attribute_value_id: 5, attribute_value_name: "S" },
    {
      attribute_id: 2,
      attribute_name: "Color",
      attribute_value_id: 9,
      attribute_value_name: "Red",
    },
  ],
  sku: "PH-5-9",
  price: "100.00",
  special_price: "",
  quantity: "",
  total_quantity: "",
  status: true,
  images: [],
  ...over,
});

describe("inventory lines", () => {
  it("labels a combination", () => {
    expect(comboLabel(line())).toBe("Size: S, Color: Red");
  });

  it("is not started when nothing but the suggested values are there", () => {
    expect(isStarted(line(), "100.00")).toBe(false);
    expect(isStarted(line({ price: "100" }), "100.00")).toBe(false); // 100 and 100.00 are the same price
  });

  it("is started by a picture, stock, a special price, a saved id or another price", () => {
    expect(isStarted(line({ quantity: "3" }), "100")).toBe(true);
    expect(isStarted(line({ total_quantity: "3" }), "100")).toBe(true);
    expect(isStarted(line({ special_price: "80" }), "100")).toBe(true);
    expect(isStarted(line({ id: 4 }), "100")).toBe(true);
    expect(isStarted(line({ price: "90" }), "100")).toBe(true);
    expect(isStarted(line({ images: [{ image_name: "a", dir_name: "d", url: "u" }] }), "100")).toBe(
      true,
    );
  });

  it("needs a SKU, price, quantity and total quantity once started", () => {
    const ok = line({ quantity: "2", total_quantity: "2" });
    expect(isInvalid(ok)).toBe(false);
    expect(isInvalid({ ...ok, sku: " " })).toBe(true);
    expect(isInvalid({ ...ok, price: "" })).toBe(true);
    expect(isInvalid({ ...ok, quantity: "-1" })).toBe(true);
    expect(isInvalid({ ...ok, total_quantity: "" })).toBe(true);
  });

  it("builds the payload with numbers and the whole combination", () => {
    const payload = toPayload(line({ quantity: "2", total_quantity: "5", sku: " PH " }));
    expect(payload).toMatchObject({
      sku: "PH",
      quantity: 2,
      total_quantity: 5,
      status: 1,
      id: null,
    });
    expect(payload.attributes).toEqual([
      { attribute_id: 1, attribute_value_id: 5 },
      { attribute_id: 2, attribute_value_id: 9 },
    ]);
  });

  it("turns a saved line from the API into form text", () => {
    const l = toLine({
      id: 3,
      attributes: line().attributes,
      sku: "A",
      price: "10.00",
      special_price: "",
      quantity: 0,
      total_quantity: null,
      status: 0,
      images: [{ image_name: "a.png", dir_name: null, image_url: "http://x/a.png" }],
    });
    expect(l).toMatchObject({ quantity: "0", total_quantity: "", status: false });
    expect(l.images[0]).toEqual({ image_name: "a.png", dir_name: "", url: "http://x/a.png" });
  });
});
