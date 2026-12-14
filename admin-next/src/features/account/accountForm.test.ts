import { describe, expect, it } from "vitest";
import {
  accountItemsFor,
  accountNavFor,
  changePasswordSchema,
  countryLabel,
  monthlyCents,
  planChange,
  userTypeLabel,
} from "./accountForm";

const ok = {
  current_password: "Old#pass1",
  password: "New#pass1",
  password_confirmation: "New#pass1",
};
const problems = (v: object) =>
  changePasswordSchema.safeParse(v).error?.issues.map((i) => `${i.path.join(".")}: ${i.message}`) ??
  [];

describe("change password", () => {
  it("accepts a new password that follows the rules", () => {
    expect(problems(ok)).toEqual([]);
  });

  it("needs the current password", () => {
    expect(problems({ ...ok, current_password: "" })).toContain(
      "current_password: Current password is required",
    );
  });

  it("applies the password rules to the new one", () => {
    expect(problems({ ...ok, password: "short", password_confirmation: "short" })[0]).toMatch(
      /^password: /,
    );
  });

  it("needs the repeat to match", () => {
    expect(problems({ ...ok, password_confirmation: "Other#pass1" })).toEqual([
      "password_confirmation: Passwords do not match",
    ]);
  });

  it("refuses the current password as the new one", () => {
    expect(problems({ ...ok, current_password: "New#pass1" })).toEqual([
      "password: The new password must be different from the current one",
    ]);
  });
});

describe("labels", () => {
  it("names the user types and countries", () => {
    expect(userTypeLabel("sub_admin")).toBe("Sub Admin");
    expect(userTypeLabel("vendor")).toBe("Vendor");
    expect(countryLabel(2)).toBe("Panama");
    expect(countryLabel(null)).toBe("");
  });
});

describe("what each kind of person sees on the account page", () => {
  const nav = (type: string) => accountNavFor(type).map((i) => i.label);

  it("gives the vendor and their staff a membership, and the admin the plans", () => {
    expect(nav("vendor")).toEqual([
      "Profile",
      "My Membership",
      "Payment History",
      "Membership History",
      "Security",
      "Language Settings",
    ]);
    expect(nav("staff")).toEqual([
      "Profile",
      "My Membership",
      "Payment History",
      "Membership History",
      "Security",
      "Language Settings",
    ]);
    expect(nav("admin")).toEqual([
      "Profile",
      "Add Subscription Plan",
      "Subscription Plans",
      "Subscribers List",
      "Security",
      "Language Settings",
    ]);
    expect(nav("sub_admin")).toEqual(["Profile", "Security", "Language Settings"]);
    expect(nav("user")).toEqual([]);
  });

  it("lets only the vendor open Change Plan (it is not listed on the left)", () => {
    expect(accountItemsFor("vendor").map((i) => i.id)).toContain("change-plan");
    for (const type of ["staff", "admin", "sub_admin", "user"]) {
      expect(accountItemsFor(type).map((i) => i.id)).not.toContain("change-plan");
    }
    expect(nav("vendor")).not.toContain("Change Plan");
  });
});

describe("comparing plans", () => {
  const plan = (cents: number, interval: string, count = 1) => ({
    id: "p",
    nickname: "P",
    unit_amount: cents,
    currency: "usd",
    active: true,
    recurring: { interval, interval_count: count },
  });
  const have = (amount: string, interval = "month", count = 1) =>
    ({
      stripe_plan_id: "have",
      plan_amount: amount,
      plan_interval: interval,
      plan_interval_count: count,
    }) as never;

  it("counts everything per month", () => {
    expect(monthlyCents(3000, "month", 1)).toBe(3000);
    expect(monthlyCents(30000, "year", 1)).toBe(2500);
    expect(monthlyCents(9000, "month", 3)).toBe(3000);
    expect(Math.round(monthlyCents(1000, "week", 1))).toBe(4333);
  });

  it("calls a dearer plan an upgrade, a cheaper one a downgrade and the same one current", () => {
    expect(planChange(have("30.00"), plan(6000, "month"))).toBe("upgrade");
    expect(planChange(have("60.00"), plan(2000, "month"))).toBe("downgrade");
    expect(planChange(have("30.00"), { ...plan(3000, "month"), id: "have" })).toBe("current");
    expect(planChange(null, plan(3000, "month"))).toBeNull();
  });

  it("looks at the cost per month, not at the number printed on the plan", () => {
    expect(planChange(have("30.00"), plan(30000, "year"))).toBe("downgrade"); // 300 a year is 25 a month
    expect(planChange(have("30.00"), plan(1000, "week"))).toBe("upgrade"); // 10 a week is ~43 a month
  });
});
