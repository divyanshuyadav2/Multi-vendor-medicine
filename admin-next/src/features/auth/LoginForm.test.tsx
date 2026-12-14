import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { LoginForm } from "./LoginForm";

const replace = vi.hoisted(() => vi.fn());
const login = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));
vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));
vi.mock("@/core/auth", () => ({
  login,
  getSessionUser: () => ({ user_type: "admin", permissions: [] }),
}));
vi.mock("@/shared/layout/menu/access", () => ({ firstAllowedPath: () => "/dashboard" }));

describe("the sign-in form, as in the old admin", () => {
  beforeEach(() => {
    replace.mockReset();
    login.mockReset();
  });

  it("tells what is missing in the old words, under each field, once the form is sent", async () => {
    render(<LoginForm />);
    expect(screen.queryByText("Email is required")).toBeNull(); // nothing is shown before it is touched
    fireEvent.click(screen.getByRole("button", { name: "Log In" }));
    expect(await screen.findByText("Email is required")).toBeInTheDocument();
    expect(screen.getByText("Password is required")).toBeInTheDocument();
    expect(login).not.toHaveBeenCalled();
  });

  it("says when the email is not an email, after leaving the field", async () => {
    render(<LoginForm />);
    const email = screen.getByLabelText("Email");
    fireEvent.change(email, { target: { value: "nobody" } });
    fireEvent.blur(email);
    expect(await screen.findByText("Email must be a valid email address")).toBeInTheDocument();
  });

  it("starts with the password hidden, and the eye shows and hides it", () => {
    render(<LoginForm />);
    const password = screen.getByLabelText("Password");
    expect(password).toHaveAttribute("type", "password");
    fireEvent.click(screen.getByRole("button", { name: "Show password" }));
    expect(password).toHaveAttribute("type", "text");
    fireEvent.click(screen.getByRole("button", { name: "Hide password" }));
    expect(password).toHaveAttribute("type", "password");
  });

  it("shows a refusal from the server in a red message", async () => {
    const { ApiError } = await import("@/core/api");
    login.mockRejectedValue(new ApiError("The username or password is incorrect.", 200));
    render(<LoginForm />);
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "a@b.com" } });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "secret" } });
    fireEvent.click(screen.getByRole("button", { name: "Log In" }));
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("The username or password is incorrect.");
    expect(alert).toHaveClass("alert-danger");
    expect(replace).not.toHaveBeenCalled();
  });

  it("shows the green logged-in line, then moves on after a second", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    login.mockResolvedValue(undefined);
    render(<LoginForm />);
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "a@b.com" } });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "secret" } });
    fireEvent.click(screen.getByRole("button", { name: "Log In" }));
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveClass("alert-success");
    expect(replace).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1000);
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/dashboard"));
    vi.useRealTimers();
  });
});
