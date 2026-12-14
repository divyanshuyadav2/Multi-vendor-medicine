import { describe, expect, it } from "vitest";
import {
  buildPromoPayload,
  emptyPromo,
  promoSchema,
  valuesFromPromo,
  windowChoices,
  type PromoFormValues,
} from "./promoForm";
import type { PromoCode } from "./types";

const valid = (over: Partial<PromoFormValues> = {}): PromoFormValues => ({
  ...emptyPromo("2030-01-01"),
  name: "Spring",
  coupon_code: "SPRING10",
  type: "percentage",
  value: "10",
  products: [{ id: 5, label: "Tea" }],
  ...over,
});
const problems = (v: PromoFormValues) => {
  const r = promoSchema.safeParse(v);
  return r.success
    ? {}
    : Object.fromEntries(r.error.issues.map((i) => [String(i.path[0]), i.message]));
};

describe("promo code form", () => {
  it("accepts a complete form and says what is missing on an empty one", () => {
    expect(problems(valid())).toEqual({});
    expect(Object.keys(problems(emptyPromo("2030-01-01"))).sort()).toEqual(
      ["coupon_code", "name", "products", "type", "value"].sort(),
    );
  });

  it("limits a percentage to 100 and wants a positive value", () => {
    expect(problems(valid({ value: "150" })).value).toMatch(/more than 100/);
    expect(problems(valid({ type: "fixed", value: "150" }))).toEqual({});
    expect(problems(valid({ value: "0" })).value).toBeTruthy();
    expect(problems(valid({ value: "abc" })).value).toBeTruthy();
  });

  it("checks the limits, the dates and the window", () => {
    expect(problems(valid({ max_value: "0" })).max_value).toBeTruthy();
    expect(problems(valid({ max_frequency: "1.5" })).max_frequency).toBeTruthy();
    expect(problems(valid({ max_user_frequency: "0" })).max_user_frequency).toBeTruthy();
    expect(problems(valid({ end_date: "2029-12-31" })).end_date).toMatch(/before the start/);
    expect(problems(valid({ end_date: "2030-01-01" }))).toEqual({});
    expect(problems(valid({ recurring_days: "0" })).recurring_days).toBeTruthy();
  });

  it("sends empty boxes as no limit, drops the cap of a fixed amount and the window of a daily promo", () => {
    expect(
      buildPromoPayload(valid({ max_value: "", recurrence: "Weekly", recurring_days: "3" })),
    ).toMatchObject({
      max_value: null,
      max_frequency: null,
      recurrence: "Weekly",
      recurring_days: 3,
      product_ids: [5],
      value: 10,
    });
    expect(buildPromoPayload(valid({ type: "fixed", max_value: "50" })).max_value).toBeNull();
    expect(
      buildPromoPayload(valid({ recurrence: "Daily", recurring_days: "4" })).recurring_days,
    ).toBeNull();
    expect(buildPromoPayload(valid({ recurrence: "" })).recurrence).toBeNull();
  });

  it("fills the form from a saved promo code", () => {
    const saved = {
      id: 1,
      name: "N",
      coupon_code: "C",
      description: null,
      type: "fixed",
      value: "5.50",
      max_value: null,
      max_frequency: 20,
      max_user_frequency: null,
      start_date: "2030-01-01 00:00:00",
      end_date: null,
      recurrence: "Weekly",
      recurring_days: 3,
      product_ids: [7],
      products: [{ id: 7, sku: "S", product_name: "Tea", store_id: 1, store_name: "Shop" }],
      status: false,
      next_schedules: [],
      created_at: null,
    } satisfies PromoCode;
    expect(valuesFromPromo(saved)).toMatchObject({
      value: "5.5",
      start_date: "2030-01-01",
      end_date: "",
      max_frequency: "20",
      recurring_days: "3",
      status: false,
      products: [{ id: 7, label: "Tea" }],
    });
  });

  it("offers 1 to the length of the recurrence, at most 30, and none for daily", () => {
    const list = [
      { id: 1, title: "Daily", days: 1 },
      { id: 2, title: "Weekly", days: 7 },
      { id: 3, title: "Annually", days: 365 },
    ];
    expect(windowChoices(list, "weekly")).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(windowChoices(list, "Annually")).toHaveLength(30);
    expect(windowChoices(list, "Daily")).toEqual([]);
    expect(windowChoices(list, "")).toEqual([]);
  });
});
