import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useSessionStore } from "@/core/auth";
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
vi.mock("@/shared/layout/PageTitle", () => ({
  PageTitle: ({ title }: { title: string }) => <h1>{title}</h1>,
}));

const user = {
  user_id: 5,
  first_name: "Ana",
  last_name: "Lopez",
  email: "ana@example.com",
  country_id: 1,
  user_type: "staff",
  role: 1,
  permissions: [],
  mobile: "9876543210",
  dob: "1990-02-03",
  gender: "female",
  employee_position_name: "Cashier",
};

function show() {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <AccountPage />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  post.mockReset();
  get.mockReset();
  useSessionStore.setState({ user });
});

describe("Account Settings", () => {
  it("starts on the profile with the person's details", () => {
    show();
    expect(screen.getByText("ana@example.com")).toBeInTheDocument();
    expect(screen.getByText("India")).toBeInTheDocument();
    expect(screen.getByText("Cashier")).toBeInTheDocument();
  });

  it("hides the staff-only details from a vendor", () => {
    useSessionStore.setState({ user: { ...user, user_type: "vendor" } });
    show();
    expect(screen.queryByText("Employee Position")).not.toBeInTheDocument();
    expect(screen.queryByText("Date of Birth")).not.toBeInTheDocument();
  });

  it("changes the password through the server", async () => {
    post.mockResolvedValue({ status: true, message: "Password has been changed successfully." });
    show();
    await userEvent.click(screen.getByRole("button", { name: /security/i }));
    await userEvent.type(screen.getByLabelText(/current password/i), "Old#pass1");
    await userEvent.type(screen.getByLabelText(/^new password/i), "New#pass1");
    await userEvent.type(screen.getByLabelText(/confirm password/i), "New#pass1");
    await userEvent.click(screen.getByRole("button", { name: "Change Password" }));
    await vi.waitFor(() => expect(post).toHaveBeenCalled());
    expect(post).toHaveBeenCalledWith("change_password", {
      current_password: "Old#pass1",
      password: "New#pass1",
      password_confirmation: "New#pass1",
    });
  });

  it("does not call the server when the passwords differ", async () => {
    show();
    await userEvent.click(screen.getByRole("button", { name: /security/i }));
    await userEvent.type(screen.getByLabelText(/current password/i), "Old#pass1");
    await userEvent.type(screen.getByLabelText(/^new password/i), "New#pass1");
    await userEvent.type(screen.getByLabelText(/confirm password/i), "Different#1");
    await userEvent.click(screen.getByRole("button", { name: "Change Password" }));
    expect(await screen.findByText("Passwords do not match")).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();
  });

  it("saves a new name and keeps it in the session", async () => {
    post.mockResolvedValue({
      status: true,
      profile: {
        first_name: "Mia",
        last_name: "Lopez",
        image_name: null,
        dir_name: null,
        profile_image: null,
      },
    });
    show();
    const first = screen.getByLabelText(/^first name/i);
    await userEvent.clear(first);
    await userEvent.type(first, "Mia");
    await userEvent.click(screen.getByRole("button", { name: "Update Profile" }));
    await vi.waitFor(() => expect(post).toHaveBeenCalled());
    expect(post).toHaveBeenCalledWith("account/profile", {
      first_name: "Mia",
      last_name: "Lopez",
      image_name: "",
      dir_name: "",
    });
    await vi.waitFor(() => expect(useSessionStore.getState().user?.first_name).toBe("Mia"));
  });

  it("does not save an empty name", async () => {
    show();
    await userEvent.clear(screen.getByLabelText(/^first name/i));
    await userEvent.click(screen.getByRole("button", { name: "Update Profile" }));
    expect(await screen.findByText("First name is required")).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();
  });

  it("locks a vendor's name", () => {
    useSessionStore.setState({ user: { ...user, user_type: "vendor" } });
    show();
    expect(screen.getByLabelText(/^first name/i)).toBeDisabled();
    expect(screen.getByLabelText(/^last name/i)).toBeDisabled();
  });
});

describe("Subscription plans (admin)", () => {
  const admin = { ...user, user_type: "admin" };
  const plan = {
    id: "price_1",
    nickname: "Gold",
    unit_amount: 2500,
    currency: "inr",
    active: true,
    recurring: { interval: "month", interval_count: 3 },
  };

  it("shows the plan pages to the admin only", () => {
    useSessionStore.setState({ user: admin });
    const { unmount } = show();
    expect(screen.getByRole("button", { name: "Add Subscription Plan" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Subscription Plans" })).toBeInTheDocument();
    unmount();
    for (const type of ["vendor", "staff", "sub_admin"]) {
      useSessionStore.setState({ user: { ...user, user_type: type } });
      const view = show();
      expect(
        screen.queryByRole("button", { name: "Add Subscription Plan" }),
      ).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Subscription Plans" })).not.toBeInTheDocument();
      view.unmount();
    }
  });

  it("adds a plan with the name, amount and cycle", async () => {
    useSessionStore.setState({ user: admin });
    get.mockResolvedValue({ status: true, data: [] });
    post.mockResolvedValue({ status: true, message: "Added plan successfully." });
    show();
    await userEvent.click(screen.getByRole("button", { name: "Add Subscription Plan" }));
    await userEvent.type(screen.getByLabelText(/plan name/i), "Gold");
    await userEvent.type(screen.getByLabelText(/^amount/i), "24.99");
    await userEvent.selectOptions(screen.getByLabelText(/interval/i), "quarter");
    await userEvent.click(screen.getByRole("button", { name: "Submit" }));
    await vi.waitFor(() => expect(post).toHaveBeenCalled());
    expect(post).toHaveBeenCalledWith("admin/add-plan", {
      nickname: "Gold",
      amount: "24.99",
      interval: "quarter",
    });
  });

  it.each(["", "abc", "0", "0.4", "1.234", "-5"])("does not send the amount %j", async (amount) => {
    useSessionStore.setState({ user: admin });
    show();
    await userEvent.click(screen.getByRole("button", { name: "Add Subscription Plan" }));
    await userEvent.type(screen.getByLabelText(/plan name/i), "Gold");
    if (amount) await userEvent.type(screen.getByLabelText(/^amount/i), amount);
    await userEvent.selectOptions(screen.getByLabelText(/interval/i), "month");
    await userEvent.click(screen.getByRole("button", { name: "Submit" }));
    await vi.waitFor(() => expect(screen.getAllByText(/amount/i).length).toBeGreaterThan(1));
    expect(post).not.toHaveBeenCalled();
  });

  it("lists the plans as cards and changes a name and the on/off", async () => {
    useSessionStore.setState({ user: admin });
    get.mockResolvedValue({ status: true, data: [plan] });
    post.mockResolvedValue({ status: true, message: "Updated plan successfully." });
    show();
    await userEvent.click(screen.getByRole("button", { name: "Subscription Plans" }));
    const card = await screen.findByRole("listitem", { name: "Gold" });
    expect(card).toHaveTextContent("₹25");
    expect(card).toHaveTextContent("every 3 months");
    await userEvent.click(screen.getByRole("button", { name: "Edit" }));
    const name = screen.getByLabelText(/plan name/i);
    await userEvent.clear(name);
    await userEvent.type(name, "Gold Plus");
    await userEvent.click(screen.getByRole("switch", { name: "Active" }));
    await userEvent.click(screen.getByRole("button", { name: "Update" }));
    await vi.waitFor(() => expect(post).toHaveBeenCalled());
    expect(post).toHaveBeenCalledWith("admin/update-plan", {
      plan_id: "price_1",
      nickname: "Gold Plus",
      active: false,
    });
  });

  it("draws no items, and does not fail, while the signed-in user is not known yet", () => {
    useSessionStore.setState({ user: null });
    show();
    expect(screen.getByRole("heading", { name: "Account Settings" })).toBeInTheDocument();
    expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
  });
});
