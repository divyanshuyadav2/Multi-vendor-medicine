import { z } from "zod";
import { matchPasswords, passwordSchema } from "@/shared/forms/password";

/** Who sees an item: the vendor and their staff have a membership; the admin manages the plans and subscribers. */
const EVERYONE = ["admin", "vendor", "staff", "sub_admin"] as const;
const MEMBERS = ["vendor", "staff"] as const;
const ADMIN = ["admin"] as const;

/** The items down the left of the Account page, as the old Account Options sidebar listed them. */
export const ACCOUNT_ITEMS = [
  { id: "profile", label: "Profile", icon: "user", for: EVERYONE },
  { id: "membership", label: "My Membership", icon: "crown", for: MEMBERS },
  { id: "payment-history", label: "Payment History", icon: "receipt", for: MEMBERS },
  { id: "membership-history", label: "Membership History", icon: "history", for: MEMBERS },
  // reached from My Membership ("Change Plan"), not listed down the left (the old sidebar hid it too)
  { id: "change-plan", label: "Change Plan", icon: "up", for: ["vendor"], hidden: true },
  { id: "add-plan", label: "Add Subscription Plan", icon: "plus", for: ADMIN },
  { id: "plans", label: "Subscription Plans", icon: "list", for: ADMIN },
  { id: "subscribers", label: "Subscribers List", icon: "users", for: ADMIN },
  { id: "security", label: "Security", icon: "shield", for: EVERYONE },
  { id: "language-settings", label: "Language Settings", icon: "globe", for: EVERYONE },
] as const;
export type AccountItemId = (typeof ACCOUNT_ITEMS)[number]["id"];
type AccountItem = (typeof ACCOUNT_ITEMS)[number];

/** What a person of this type may open (the server refuses the rest to them as well). */
export const accountItemsFor = (userType: string | undefined): AccountItem[] =>
  ACCOUNT_ITEMS.filter((i) => (i.for as readonly string[]).includes(userType ?? ""));

/** The items shown in the list on the left. */
export const accountNavFor = (userType: string | undefined) =>
  accountItemsFor(userType).filter((i) => !("hidden" in i));

/** Change password: the old one, a new one that follows the password rules and differs from it, and its repeat. */
export const changePasswordSchema = z
  .object({
    current_password: z.string().min(1, "Current password is required"),
    password: passwordSchema,
    password_confirmation: z.string().min(1, "Confirm password is required"),
  })
  .refine(...matchPasswords("password", "password_confirmation"))
  .refine((v) => v.password === "" || v.password !== v.current_password, {
    path: ["password"],
    message: "The new password must be different from the current one",
  });
export type ChangePasswordValues = z.infer<typeof changePasswordSchema>;

const TYPES: Record<string, string> = {
  admin: "Admin",
  vendor: "Vendor",
  staff: "Staff",
  sub_admin: "Sub Admin",
};
export const userTypeLabel = (type: string) => TYPES[type] ?? type;

export const countryLabel = (countryId: number | null | undefined) =>
  countryId === 1 ? "India" : countryId === 2 ? "Panama" : "";

/** Profile: a name (a vendor's stays as their legal name, so the form disables it) and a picture (optional). */
export const profileSchema = z.object({
  first_name: z.string().trim().min(1, "First name is required").max(255, "First name is too long"),
  last_name: z.string().trim().min(1, "Last name is required").max(255, "Last name is too long"),
  image: z.object({ image_name: z.string(), dir_name: z.string(), url: z.string() }).nullable(),
});
export type ProfileValues = z.infer<typeof profileSchema>;

/** The billing cycles the admin offers, as the old form listed them. */
export const PLAN_INTERVALS = [
  { value: "week", label: "Weekly" },
  { value: "month", label: "Monthly" },
  { value: "quarter", label: "Every 3 Month" },
  { value: "semiannual", label: "Every 6 Month" },
  { value: "year", label: "Yearly" },
] as const;

/** A new plan: a name, an amount in dollars (at least 0.50, cents allowed) and a cycle. */
export const planSchema = z.object({
  nickname: z.string().trim().min(1, "Plan Name is required").max(50, "Plan Name is too long"),
  amount: z
    .string()
    .trim()
    .min(1, "Amount is required")
    .regex(/^\d{1,6}(\.\d{1,2})?$/, "Enter an amount like 25 or 24.99")
    .refine((v) => Number(v) >= 0.5, "The amount must be at least 0.50"),
  interval: z.enum(["week", "month", "quarter", "semiannual", "year"], {
    message: "Interval is required",
  }),
});
export type PlanValues = z.infer<typeof planSchema>;

/** The new name of a plan, and whether vendors can still choose it. */
export const planEditSchema = z.object({
  nickname: planSchema.shape.nickname,
  active: z.boolean(),
});
export type PlanEditValues = z.infer<typeof planEditSchema>;

export interface Plan {
  id: string;
  nickname: string;
  unit_amount: number;
  currency: string;
  active: boolean;
  recurring: { interval: string | null; interval_count: number };
}

/** "$25" or "$24.99" from the cents Stripe keeps. */
export const planPrice = (cents: number) =>
  `$${cents % 100 === 0 ? cents / 100 : (cents / 100).toFixed(2)}`;

/** "per month", "every 3 months": the line under the price. */
export function cycleText({ interval, interval_count: count }: Plan["recurring"]) {
  const unit = interval ?? "month";
  return count > 1 ? `every ${count} ${unit}s` : `per ${unit}`;
}

/** "renews monthly until cancelled" as the old card said it. */
export function renewsText({ interval, interval_count: count }: Plan["recurring"]) {
  if (count > 1) return `renews every ${count} ${interval}s until cancelled`;
  const word =
    { week: "weekly", month: "monthly", year: "yearly" }[interval ?? "month"] ?? "monthly";
  return `renews ${word} until cancelled`;
}

/** A membership as the subscriptions list and "My Membership" show it. */
export interface Membership {
  id: number;
  user_id: number;
  vendor_email?: string | null;
  stripe_subscription_id: string;
  stripe_plan_id: string;
  plan_nickname: string | null;
  /** dollars, "30.00" */
  plan_amount: string;
  plan_interval: string | null;
  plan_interval_count: number;
  payer_email: string | null;
  plan_period_start: string | null;
  plan_period_end: string | null;
  status: string;
  pending_plan_nickname: string | null;
  payment_method: string | null;
  payment_method_detail: {
    id: string;
    card: { brand: string | null; last4: string | null };
  } | null;
  store_name: string | null;
}

export interface PendingPlan {
  plan_id: string;
  plan_nickname: string;
  plan_amount: string;
  plan_interval: string | null;
  activates_at: string | null;
}

/** What choosing a plan would do and cost, worked out by the server. Money is in cents. */
export interface PlanPreview {
  action: "subscribe" | "upgrade" | "downgrade" | "same";
  new_plan: string;
  new_amount: number;
  credit: number;
  days_left: number;
  days_total: number;
  due_now: number;
  starts_at: string | null;
}

/** What a plan costs per month, so a weekly and a yearly plan can be compared (the server does the same sum). */
export function monthlyCents(cents: number, interval: string | null, count: number) {
  const perMonth = { day: 30, week: 52 / 12, month: 1, year: 1 / 12 }[interval ?? "month"] ?? 1;
  return (cents * perMonth) / Math.max(1, count);
}

/** The badge of a plan next to the one the vendor has: Current, Upgrade or Downgrade. */
export function planChange(
  current: Membership | null,
  plan: Plan,
): "current" | "upgrade" | "downgrade" | null {
  if (!current) return null;
  if (current.stripe_plan_id === plan.id) return "current";
  const have = monthlyCents(
    Math.round(Number(current.plan_amount) * 100),
    current.plan_interval,
    current.plan_interval_count,
  );
  const want = monthlyCents(
    plan.unit_amount,
    plan.recurring.interval,
    plan.recurring.interval_count,
  );
  return want > have ? "upgrade" : "downgrade";
}

/** A $0 plan is the free trial every new vendor starts on (it ends after a year unless a paid plan is chosen). */
export const isFreeTrial = (m: Pick<Membership, "plan_amount">) => Number(m.plan_amount) === 0;

/** The line under the title of an item, as the old Account Options page worded it. */
export const ITEM_HINT: Partial<Record<AccountItemId, string>> = {
  "change-plan":
    "Enjoy the flexibility to grow with your business. Upgrade your plan at any time and enjoy additional benefits immediately. A lower plan starts when the period you have paid for ends.",
};
