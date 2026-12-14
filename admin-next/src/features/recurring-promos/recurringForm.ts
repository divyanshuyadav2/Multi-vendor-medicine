import { z } from "zod";
import { money } from "@/shared/utils/money";
import type { RecurringPromo } from "./types";

const text = z.string().trim();
const number = (v: string) => (v.trim() === "" ? NaN : Number(v));

export const recurringSchema = z
  .object({
    name: text.min(1, "Recurring Purchase Name is required").max(255, "Name is too long"),
    start_date: text.min(1, "Start date is required"),
    type: z.enum(["percentage", "amount", ""]),
    value: text,
    firsttype: z.enum(["percentage", "amount", ""]),
    firstvalue: text,
    status: z.boolean(),
    recurrence: z.array(z.number()),
    products: z.array(z.object({ id: z.number(), label: z.string() })),
  })
  .superRefine((v, ctx) => {
    const issue = (path: string, message: string) =>
      ctx.addIssue({ code: "custom", path: [path], message });
    if (v.type === "") issue("type", "Recurring Purchase Type is required");
    if (v.firsttype === "") issue("firsttype", "Starting Recurring Purchase Type is required");
    for (const [kind, key, label] of [
      [v.type, "value", "Recurring Purchase value"],
      [v.firsttype, "firstvalue", "Starting Recurring Purchase value"],
    ] as const) {
      const n = number(v[key]);
      if (!Number.isFinite(n) || n < 0) issue(key, `${label} is required (0 or more)`);
      else if (kind === "percentage" && n > 100) issue(key, "A percentage cannot be more than 100");
    }
    if (v.recurrence.length === 0) issue("recurrence", "Purchase Recurrence is required");
    if (v.products.length === 0) issue("products", "Select at least one product");
  });

export type RecurringFormValues = z.infer<typeof recurringSchema>;

export function emptyRecurring(today: string): RecurringFormValues {
  return {
    name: "",
    start_date: today,
    type: "",
    value: "",
    firsttype: "",
    firstvalue: "",
    status: true,
    recurrence: [],
    products: [],
  };
}

const plain = (n: string) => String(Number(n));

/** The form's values for a recurring promo that is being edited. */
export function valuesFromRecurring(p: RecurringPromo): RecurringFormValues {
  return {
    name: p.name,
    start_date: (p.start_date ?? "").slice(0, 10),
    type: p.type,
    value: plain(p.value),
    firsttype: p.firsttype,
    firstvalue: plain(p.firstvalue),
    status: p.status === "active",
    recurrence: p.recurrence_ids,
    products: p.product_json.flatMap((store) =>
      store.products.map((x) => ({
        id: x.product_id,
        label: x.product_name ?? x.product_sku ?? `Product ${x.product_id}`,
      })),
    ),
  };
}

/** What the server is sent. It groups the products by store itself, so only their ids are sent. */
export function buildRecurringPayload(v: RecurringFormValues) {
  return {
    name: v.name.trim(),
    start_date: v.start_date,
    type: v.type,
    value: Number(v.value),
    firsttype: v.firsttype,
    firstvalue: Number(v.firstvalue),
    recurrence: v.recurrence,
    status: v.status ? "active" : "inactive",
    product_ids: v.products.map((p) => p.id),
  };
}

export const discountText = (type: string, value: string) =>
  type === "percentage" ? `${Number(value)}%` : money(value);

export const kindText = (type: string) => (type === "percentage" ? "Percentage" : "Fixed Amount");
