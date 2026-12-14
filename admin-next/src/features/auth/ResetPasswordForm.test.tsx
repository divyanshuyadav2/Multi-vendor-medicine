import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ResetPasswordForm } from "./ResetPasswordForm";
import { useResetFlow } from "./resetFlow";

const replace = vi.hoisted(() => vi.fn());
const reset = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));
vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));
vi.mock("./passwordResetApi", () => ({ resetPassword: reset }));

const fill = (password: string, confirm: string) => {
  fireEvent.change(screen.getByLabelText("New Password"), { target: { value: password } });
  fireEvent.change(screen.getByLabelText(/Confirm Password/), { target: { value: confirm } });
  fireEvent.click(screen.getByRole("button", { name: "Reset Password" }));
};

describe("reset password, as in the old admin", () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    replace.mockReset();
    reset
      .mockReset()
      .mockResolvedValue({ message: "Password changed successfully, Please Login." });
    useResetFlow.getState().set(9, "t0ken");
  });
  afterEach(() => vi.useRealTimers());

  it("says what is missing, in the old words", async () => {
    render(<ResetPasswordForm userId={9} />);
    fireEvent.click(screen.getByRole("button", { name: "Reset Password" }));
    expect(await screen.findByText("Password is required")).toBeInTheDocument();
    expect(screen.getByText("Confirm Password is required")).toBeInTheDocument();
    expect(reset).not.toHaveBeenCalled();
  });

  it("gives the one long strength note for a weak password, and the mismatch note", async () => {
    render(<ResetPasswordForm userId={9} />);
    fill("weak", "weak");
    expect(await screen.findByText(/minimum of eight characters long/)).toBeInTheDocument();
    fill("Str0ng!pass", "Different1!");
    expect(
      await screen.findByText("The confirmed password must match the new password"),
    ).toBeInTheDocument();
    expect(reset).not.toHaveBeenCalled();
  });

  it("changes the password, shows the green line, and goes to the login after four seconds", async () => {
    render(<ResetPasswordForm userId={9} />);
    fill("Str0ng!pass", "Str0ng!pass");
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveClass("alert-success");
    expect(reset).toHaveBeenCalledWith({
      user_id: 9,
      reset_token: "t0ken",
      password: "Str0ng!pass",
      confirm_password: "Str0ng!pass",
    });
    expect(useResetFlow.getState().resetToken).toBeNull(); // the one-time token is used up
    expect(replace).not.toHaveBeenCalled();
    await act(() => vi.advanceTimersByTimeAsync(4000));
    expect(replace).toHaveBeenCalledWith("/login");
  });

  it("shows the server's refusal in red", async () => {
    reset.mockRejectedValue(new Error("The reset link has expired."));
    render(<ResetPasswordForm userId={9} />);
    fill("Str0ng!pass", "Str0ng!pass");
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("The reset link has expired.");
    expect(alert).toHaveClass("alert-danger");
  });

  it("refuses a page that was not reached through the code step", () => {
    useResetFlow.getState().clear();
    render(<ResetPasswordForm userId={9} />);
    expect(screen.getByRole("alert")).toHaveTextContent("This link is not valid any more");
    expect(screen.queryByLabelText("New Password")).toBeNull();
    useResetFlow.getState().set(8, "other"); // a token for another person does not work either
    render(<ResetPasswordForm userId={9} />);
    expect(screen.getAllByRole("alert")).toHaveLength(2);
  });
});
