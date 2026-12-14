import { describe, expect, it } from "vitest";
import {
  buildRecurringPayload,
  discountText,
  emptyRecurring,
  recurringSchema,
  valuesFromRecurring,
  type RecurringFormValues,
} from "./recurringForm";
import type { RecurringPromo } from "./types";

const valid = (over: Partial<RecurringFormValues> = {}): RecurringFormValues => ({
  ...emptyRecurring("2030-01-01"),
  name: "Weekly deal",
  type: "percentage",
  value: "10",
  firsttype: "amount",
  firstvalue: "5",
  recurrence: [1, 2],
  products: [{ id: 5, label: "Tea" }],
  ...over,
});
const problems = (v: RecurringFormValues) => {
  const r = recurringSchema.safeParse(v);
  return r.success
    ? {}
    : Object.fromEntries(r.error.issues.map((i) => [String(i.path[0]), i.message]));
};

describe("recurring promo form", () => {
  it("accepts a complete form and lists what an empty one lacks", () => {
    expect(problems(valid())).toEqual({});
    expect(Object.keys(problems(emptyRecurring("2030-01-01"))).sort()).toEqual(
      ["firsttype", "firstvalue", "name", "products", "recurrence", "type", "value"].sort(),
    );
  });

  it("allows 0 and limits a percentage to 100, but not a fixed amount", () => {
    expect(problems(valid({ value: "0" }))).toEqual({});
    expect(problems(valid({ value: "101" })).value).toMatch(/more than 100/);
    expect(problems(valid({ firsttype: "percentage", firstvalue: "101" })).firstvalue).toMatch(
      /more than 100/,
    );
    expect(problems(valid({ firstvalue: "101" }))).toEqual({});
    expect(problems(valid({ value: "-1" })).value).toBeTruthy();
    expect(problems(valid({ value: "abc" })).value).toBeTruthy();
  });

  it("sends numbers and the status as the server expects", () => {
    expect(buildRecurringPayload(valid({ status: false }))).toEqual({
      name: "Weekly deal",
      start_date: "2030-01-01",
      type: "percentage",
      value: 10,
      firsttype: "amount",
      firstvalue: 5,
      recurrence: [1, 2],
      status: "inactive",
      product_ids: [5],
    });
  });

  it("fills the form from a saved promo, the products of every store together", () => {
    const saved = {
      id: 1,
      name: "N",
      start_date: "2030-01-01",
      value: "10.00",
      type: "percentage",
      firstvalue: "5.50",
      firsttype: "amount",
      recurrence_ids: [2, 4],
      recurrence_details: [],
      status: "inactive",
      product_ids: [7, 8],
      product_json: [
        {
          store_id: 1,
          store_name: "A",
          products: [{ product_id: 7, product_name: "Tea", product_sku: "T" }],
        },
        {
          store_id: 2,
          store_name: "B",
          products: [{ product_id: 8, product_name: null, product_sku: "J" }],
        },
      ],
      vendor: {
        vendor_id: 1,
        vendor_name: "V",
        user_type: "vendor",
        email: null,
        business_name: null,
        store_name: null,
      },
      created_at: null,
    } satisfies RecurringPromo;
    expect(valuesFromRecurring(saved)).toMatchObject({
      value: "10",
      firstvalue: "5.5",
      status: false,
      recurrence: [2, 4],
      products: [
        { id: 7, label: "Tea" },
        { id: 8, label: "J" },
      ],
    });
  });

  it("writes a discount as a percentage or an amount", () => {
    expect(discountText("percentage", "10.00")).toBe("10%");
    expect(discountText("amount", "5")).toBe("₹5.00");
  });
});
