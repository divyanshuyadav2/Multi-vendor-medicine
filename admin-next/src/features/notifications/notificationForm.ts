import { z } from "zod";
import type { BroadcastPayload, BroadcastStore } from "./types";

export const TITLE_MAX = 100;
export const MESSAGE_MAX = 255;
/** The most customers one "Selected customers" broadcast may go to. */
export const MAX_RECIPIENTS = 500;
/** Customer search starts after this many characters. */
export const MIN_SEARCH = 2;

const chosenCustomer = z.object({ id: z.number(), name: z.string() });
export type ChosenCustomer = z.infer<typeof chosenCustomer>;

export const notificationSchema = z
  .object({
    audience: z.enum(["all", "selected", "followers"]),
    title: z
      .string()
      .trim()
      .min(1, "Title is required")
      .max(TITLE_MAX, `Title can be at most ${TITLE_MAX} characters`),
    message: z
      .string()
      .trim()
      .min(1, "Message is required")
      .max(MESSAGE_MAX, `Message can be at most ${MESSAGE_MAX} characters`),
    store_id: z.string(),
    customers: z.array(chosenCustomer),
  })
  .superRefine((v, ctx) => {
    const issue = (path: string, message: string) =>
      ctx.addIssue({ code: "custom", path: [path], message });
    if (v.audience === "selected") {
      if (v.customers.length === 0) issue("customers", "Select at least one customer");
      else if (v.customers.length > MAX_RECIPIENTS)
        issue("customers", `You can select at most ${MAX_RECIPIENTS} customers`);
    }
    if (v.audience === "followers" && !v.store_id) issue("store_id", "Store is required");
  });

/** What the form holds (before zod trims the text). */
export type NotificationFormValues = z.input<typeof notificationSchema>;

/** User types that send to customers directly (All / Selected); everyone else sends to a store's followers. */
export const CUSTOMER_SENDERS: readonly string[] = ["admin", "sub_admin"];
export const sendsToCustomers = (userType: string | null | undefined) =>
  CUSTOMER_SENDERS.includes(userType ?? "");

/**
 * The empty form. An admin (or sub admin) starts on "All customers"; a retailer or staff member always sends to the followers of a
 * store, already chosen when they have only one.
 */
export function emptyNotification(
  isAdmin: boolean,
  stores: readonly BroadcastStore[] = [],
): NotificationFormValues {
  return {
    audience: isAdmin ? "all" : "followers",
    title: "",
    message: "",
    store_id: !isAdmin && stores.length === 1 ? String(stores[0].store_id) : "",
    customers: [],
  };
}

/** The body of `notification/broadcast/send`: only the fields the chosen audience needs. */
export function buildBroadcastPayload(v: NotificationFormValues): BroadcastPayload {
  const base = { title: v.title.trim(), message: v.message.trim(), audience: v.audience };
  if (v.audience === "selected") return { ...base, customer_ids: v.customers.map((c) => c.id) };
  if (v.audience === "followers") return { ...base, store_id: Number(v.store_id) };
  return base;
}
