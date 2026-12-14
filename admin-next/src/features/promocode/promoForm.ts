import { z } from "zod";
import type { PromoCode, Recurrence } from "./types";

const text = z.string().trim();

/** A product picked for the promo code. Its name is kept so it can be shown without loading the whole list. */
export interface PickedProduct {
  id: number;
  label: string;
}

const isDaily = (title: string) => title.trim().toLowerCase() === "daily";
const number = (v: string) => (v.trim() === "" ? NaN : Number(v));

export const promoSchema = z
  .object({
    name: text.min(1, "Promo Name is required").max(255, "Name is too long"),
    coupon_code: text.min(1, "Promo Code is required").max(255, "Promo Code is too long"),
    description: text.max(5000, "Description is too long"),
    status: z.boolean(),
    type: z.enum(["fixed", "percentage", ""]),
    value: text,
    start_date: text.min(1, "Start date is required"),
    end_date: text,
    recurrence: text,
    recurring_days: text,
    max_value: text,
    max_frequency: text,
    max_user_frequency: text,
    products: z.array(z.object({ id: z.number(), label: z.string() })),
  })
  .superRefine((v, ctx) => {
    const issue = (path: string, message: string) =>
      ctx.addIssue({ code: "custom", path: [path], message });
    if (v.type === "") issue("type", "Type is required");
    const value = number(v.value);
    if (!Number.isFinite(value) || value <= 0) issue("value", "Value must be more than 0");
    else if (v.type === "percentage" && value > 100)
      issue("value", "A percentage cannot be more than 100");
    if (v.type === "percentage" && v.max_value !== "" && !(number(v.max_value) >= 1)) {
      issue("max_value", "Max Amount must be at least 1");
    }
    for (const key of ["max_frequency", "max_user_frequency"] as const) {
      const n = number(v[key]);
      if (v[key] !== "" && !(Number.isInteger(n) && n >= 1))
        issue(key, "Enter a whole number, 1 or more");
    }
    if (v.end_date && v.start_date && v.end_date < v.start_date) {
      issue("end_date", "End date cannot be before the start date");
    }
    if (
      v.recurring_days !== "" &&
      !(Number.isInteger(number(v.recurring_days)) && number(v.recurring_days) >= 1)
    ) {
      issue("recurring_days", "Enter a whole number of days, 1 or more");
    }
    if (v.products.length === 0) issue("products", "Select at least one product");
  });

export type PromoFormValues = z.infer<typeof promoSchema>;

export function emptyPromo(today: string): PromoFormValues {
  return {
    name: "",
    coupon_code: "",
    description: "",
    status: true,
    type: "",
    value: "",
    start_date: today,
    end_date: "",
    recurrence: "",
    recurring_days: "",
    max_value: "",
    max_frequency: "",
    max_user_frequency: "",
    products: [],
  };
}

const day = (stamp: string | null) => (stamp ? stamp.slice(0, 10) : "");
const plain = (n: string | number | null) => (n === null ? "" : String(Number(n)));

/** The form's values for a promo code that is being edited. */
export function valuesFromPromo(p: PromoCode): PromoFormValues {
  return {
    name: p.name,
    coupon_code: p.coupon_code,
    description: p.description ?? "",
    status: p.status,
    type: p.type,
    value: plain(p.value),
    start_date: day(p.start_date),
    end_date: day(p.end_date),
    recurrence: p.recurrence ?? "",
    recurring_days: plain(p.recurring_days),
    max_value: plain(p.max_value),
    max_frequency: plain(p.max_frequency),
    max_user_frequency: plain(p.max_user_frequency),
    products: p.products.map((x) => ({
      id: x.id,
      label: x.product_name ?? x.sku ?? `Product ${x.id}`,
    })),
  };
}

const orNull = (v: string) => (v.trim() === "" ? null : Number(v));

/** What the server is sent. An empty box means "no limit" (null), and a fixed amount has no cap. */
export function buildPromoPayload(v: PromoFormValues) {
  return {
    name: v.name.trim(),
    coupon_code: v.coupon_code.trim(),
    description: v.description.trim() || null,
    status: v.status,
    type: v.type,
    value: Number(v.value),
    max_value: v.type === "percentage" ? orNull(v.max_value) : null,
    max_frequency: orNull(v.max_frequency),
    max_user_frequency: orNull(v.max_user_frequency),
    start_date: v.start_date || null,
    end_date: v.end_date || null,
    recurrence: v.recurrence || null,
    recurring_days: v.recurrence && !isDaily(v.recurrence) ? orNull(v.recurring_days) : null,
    product_ids: v.products.map((p) => p.id),
  };
}

/** The days a window can last for a recurrence: 1 to its length, at most 30 (as the old form offered). */
export function windowChoices(recurrences: Recurrence[], title: string): number[] {
  const found = recurrences.find((r) => r.title.toLowerCase() === title.toLowerCase());
  if (!found || isDaily(found.title)) return [];
  return Array.from({ length: Math.min(found.days, 30) }, (_, i) => i + 1);
}

export { isDaily };
