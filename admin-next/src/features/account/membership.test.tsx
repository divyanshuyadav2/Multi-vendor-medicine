import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useSessionStore } from "@/core/auth";
import { ConfirmProvider } from "@/shared/confirm/ConfirmProvider";
import { AccountPage } from "./AccountPage";

const post = vi.fn();
const get = vi.fn();
vi.mock("@/core/auth", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/core/auth")>()),
  http: {
    post: (...args: unknown[]) => post(...args),
    get: (...args: unknown[]) => get(...args),
  },
}));
vi.mock("@/features/payment-methods/AddPaymentMethodPage", () => ({
  AddCardPanel: () => <div>card form</div>,
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => "/account-settings",
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("@/shared/layout/PageTitle", () => ({
  PageTitle: ({ title }: { title: string }) => <h1>{title}</h1>,
}));

const person = (user_type: string) => ({
  user_id: 5,
  first_name: "Ana",
  last_name: "Lopez",
  email: "ana@example.com",
  country_id: 1,
  user_type,
  role: 1,
  permissions: [],
});

const plan = (id: string, nickname: string, cents: number) => ({
  id,
  nickname,
  unit_amount: cents,
  currency: "usd",
  active: true,
  recurring: { interval: "month", interval_count: 1 },
});
const PLANS = [
  plan("price_basic", "Basic", 3000),
  plan("price_pro", "Pro", 6000),
  plan("price_lite", "Lite", 2000),
];
const membership = {
  id: 1,
  user_id: 5,
  stripe_subscription_id: "sub_1",
  stripe_plan_id: "price_basic",
  plan_nickname: "Basic",
  plan_amount: "30.00",
  plan_interval: "month",
  plan_interval_count: 1,
  payer_email: "ana@example.com",
  plan_period_start: "2026-12-01 00:00:00",
  plan_period_end: "2026-12-31 00:00:00",
  status: "active",
  payment_method: "pm_1",
  payment_method_detail: { id: "pm_1", card: { brand: "visa", last4: "4242" } },
  store_name: "Ana's Shop",
  pending_plan_nickname: null,
};
const CARDS = [
  {
    id: "pm_1",
    brand: "visa",
    funding: "credit",
    last4: "4242",
    exp_month: 1,
    exp_year: 2031,
    name: "A",
    default: true,
  },
  {
    id: "pm_2",
    brand: "mastercard",
    funding: "credit",
    last4: "1111",
    exp_month: 2,
    exp_year: 2032,
    name: "A",
    default: false,
  },
];

let current: { data: unknown; pending_plan?: unknown } = { data: membership };
let preview: unknown = {};
let rows: unknown[] = [];

function show() {
  return render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <ConfirmProvider>
        <AccountPage />
      </ConfirmProvider>
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  post.mockReset();
  get.mockReset();
  current = { data: membership };
  preview = {};
  rows = [];
  get.mockImplementation(async (url: string) => {
    if (url === "admin/current-subscription") return { status: true, ...current };
    if (url === "admin/plans") return { status: true, data: PLANS };
    if (url === "get/payment_method") return { status: true, data: CARDS };
    if (url === "admin/subscription-preview") return { status: true, data: preview };
    if (url === "admin/subscription-list")
      return { status: true, records: rows, paginate: [{ total_records: rows.length }] };
    return { status: true, data: [] };
  });
  post.mockResolvedValue({ status: true, message: "Done." });
  useSessionStore.setState({ user: person("vendor") });
});

describe("My Membership", () => {
  it("shows the plan, what it costs, when it renews and the card", async () => {
    show();
    await userEvent.click(screen.getByRole("button", { name: "My Membership" }));
    expect(await screen.findByText("Current Membership")).toBeInTheDocument();
    expect(screen.getByText("$30")).toBeInTheDocument();
    expect(screen.getByText(/2026-12-31/)).toBeInTheDocument();
    expect(screen.getAllByText(/visa •••• 4242/i).length).toBeGreaterThan(0);
    expect(screen.getByRole("button", { name: "Change Plan" })).toBeInTheDocument();
  });

  it("shows a free plan as the free trial, with when it ends and a cancel button", async () => {
    current = {
      data: {
        ...membership,
        plan_nickname: "Trial",
        plan_amount: "0.00",
        plan_period_end: "2027-07-29 00:00:00",
      },
    };
    show();
    await userEvent.click(screen.getByRole("button", { name: "My Membership" }));
    expect(await screen.findByText("Free Trial Membership")).toBeInTheDocument();
    expect(screen.getByText("You are currently on a Free Trial Membership.")).toBeInTheDocument();
    expect(screen.getByText("2027-07-29")).toBeInTheDocument();
    expect(screen.getByText(/Trial Ends/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cancel Membership" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Change Plan" })).toBeInTheDocument();
  });

  it("lists the saved cards under the membership", async () => {
    show();
    await userEvent.click(screen.getByRole("button", { name: "My Membership" }));
    expect(await screen.findByText(/mastercard •••• 1111/i)).toBeInTheDocument();
    expect(screen.getByText("Payment Methods")).toBeInTheDocument();
  });

  it("offers a plan to someone with none", async () => {
    current = { data: null };
    show();
    await userEvent.click(screen.getByRole("button", { name: "My Membership" }));
    expect(await screen.findByRole("button", { name: "Purchase a Plan" })).toBeInTheDocument();
  });

  it("gives a staff member the vendor's membership but nothing to press", async () => {
    useSessionStore.setState({ user: person("staff") });
    show();
    await userEvent.click(screen.getByRole("button", { name: "My Membership" }));
    expect(await screen.findByText("Vendor Subscription")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Change Plan" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Cancel Membership" })).not.toBeInTheDocument();
  });

  it("shows the planned plan change and lets the vendor keep the current plan", async () => {
    current = {
      data: membership,
      pending_plan: {
        plan_id: "price_lite",
        plan_nickname: "Lite",
        plan_amount: "20.00",
        plan_interval: "month",
        activates_at: "2026-12-31 00:00:00",
      },
    };
    show();
    await userEvent.click(screen.getByRole("button", { name: "My Membership" }));
    expect(await screen.findByText("Upcoming Plan")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Keep my current plan" }));
    await vi.waitFor(() =>
      expect(post).toHaveBeenCalledWith("admin/cancel-planned-plan-change", {}),
    );
  });

  it("ends the membership only after the vendor confirms", async () => {
    show();
    await userEvent.click(screen.getByRole("button", { name: "My Membership" }));
    await userEvent.click(await screen.findByRole("button", { name: "Cancel Membership" }));
    expect(post).not.toHaveBeenCalled();
    await userEvent.click(await screen.findByRole("button", { name: "Cancel membership" }));
    await vi.waitFor(() =>
      expect(post).toHaveBeenCalledWith("admin/cancel-subscription", { subscription_id: "sub_1" }),
    );
  });
});

describe("Change Plan", () => {
  async function open() {
    show();
    await userEvent.click(screen.getByRole("button", { name: "My Membership" }));
    await userEvent.click(await screen.findByRole("button", { name: "Change Plan" }));
    await screen.findByRole("listitem", { name: "Pro" });
  }

  it("goes back to My Membership from the plans", async () => {
    await open();
    await userEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(await screen.findByText("Current Membership")).toBeInTheDocument();
  });

  it("calls every plan an upgrade for someone on the free trial", async () => {
    current = { data: { ...membership, plan_amount: "0.00", stripe_plan_id: "price_trial" } };
    await open();
    for (const name of ["Basic", "Pro", "Lite"]) {
      expect(
        within(screen.getByRole("listitem", { name })).getByText("Upgrade"),
      ).toBeInTheDocument();
    }
  });

  it("marks the plans Current, Upgrade and Downgrade", async () => {
    await open();
    expect(
      within(screen.getByRole("listitem", { name: "Basic" })).getByText("Current Plan"),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole("listitem", { name: "Pro" })).getByText("Upgrade"),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole("listitem", { name: "Lite" })).getByText("Downgrade"),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole("listitem", { name: "Basic" })).getByRole("button"),
    ).toBeDisabled();
  });

  it("shows the credit for the unused days and pays the difference with the chosen card on an upgrade", async () => {
    preview = {
      action: "upgrade",
      new_plan: "Pro",
      new_amount: 6000,
      credit: 2000,
      days_left: 20,
      days_total: 30,
      due_now: 4000,
      starts_at: null,
    };
    await open();
    await userEvent.click(
      within(screen.getByRole("listitem", { name: "Pro" })).getByRole("button", { name: "SELECT" }),
    );
    expect(await screen.findByText(/Credit for 20 days remaining/i)).toBeInTheDocument();
    expect(screen.getByText(/Total due now: \$40\.00/)).toBeInTheDocument();
    await userEvent.click(screen.getByLabelText(/mastercard ending 1111/i));
    await userEvent.click(screen.getByRole("button", { name: "Subscribe" }));
    await vi.waitFor(() =>
      expect(post).toHaveBeenCalledWith("admin/subscription", {
        plan_id: "price_pro",
        payment_method: "pm_2",
      }),
    );
  });

  it("says a downgrade waits for the end of the paid period and charges nothing", async () => {
    preview = {
      action: "downgrade",
      new_plan: "Lite",
      new_amount: 2000,
      credit: 0,
      days_left: 0,
      days_total: 0,
      due_now: 0,
      starts_at: "2026-12-31 00:00:00",
    };
    await open();
    await userEvent.click(
      within(screen.getByRole("listitem", { name: "Lite" })).getByRole("button", {
        name: "SELECT",
      }),
    );
    expect(await screen.findByText(/Nothing is charged today/i)).toBeInTheDocument();
    expect(screen.getByText(/2026-12-31/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Schedule Plan Change" }));
    await vi.waitFor(() =>
      expect(post).toHaveBeenCalledWith("admin/subscription", {
        plan_id: "price_lite",
        payment_method: "pm_1",
      }),
    );
  });

  it("does not let the vendor pay without a saved card", async () => {
    get.mockImplementation(async (url: string) =>
      url === "get/payment_method"
        ? { status: true, data: [] }
        : url === "admin/plans"
          ? { status: true, data: PLANS }
          : url === "admin/subscription-preview"
            ? {
                status: true,
                data: {
                  action: "subscribe",
                  new_plan: "Pro",
                  new_amount: 6000,
                  credit: 0,
                  days_left: 0,
                  days_total: 0,
                  due_now: 6000,
                  starts_at: null,
                },
              }
            : { status: true, ...current },
    );
    await open();
    await userEvent.click(
      within(screen.getByRole("listitem", { name: "Pro" })).getByRole("button", { name: "SELECT" }),
    );
    expect(await screen.findByText("card form")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^(Subscribe|Pay \$|Schedule)/ })).toBeDisabled();
    expect(post).not.toHaveBeenCalled();
  });
});

describe("the subscriptions list", () => {
  it("lists the vendor's subscriptions with the card and status", async () => {
    rows = [
      membership,
      {
        ...membership,
        id: 2,
        stripe_subscription_id: "sub_0",
        status: "cancelled",
        plan_nickname: "Old",
      },
    ];
    show();
    await userEvent.click(screen.getByRole("button", { name: "Membership History" }));
    expect(await screen.findByText("Old")).toBeInTheDocument();
    expect(screen.getAllByText("Visa **** 4242").length).toBe(2);
    expect(screen.getByText("Active")).toBeInTheDocument();
    expect(screen.getByText("Cancelled")).toBeInTheDocument();
    // only the active one can be cancelled
    expect(screen.getAllByRole("button", { name: "Cancel membership" })).toHaveLength(1);
  });

  it("gives the admin the vendors' subscriptions to read and no way to cancel them", async () => {
    useSessionStore.setState({ user: person("admin") });
    rows = [{ ...membership, vendor_email: "vendor@example.com" }];
    show();
    await userEvent.click(screen.getByRole("button", { name: "Subscribers List" }));
    expect(await screen.findByText("vendor@example.com")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "View" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Cancel membership" })).not.toBeInTheDocument();
  });

  it("gives a staff member the list to read but not to cancel from", async () => {
    useSessionStore.setState({ user: person("staff") });
    rows = [membership];
    show();
    await userEvent.click(screen.getByRole("button", { name: "Membership History" }));
    expect(await screen.findByText("Visa **** 4242")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Cancel membership" })).not.toBeInTheDocument();
  });
});
