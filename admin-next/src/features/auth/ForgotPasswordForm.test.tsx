import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ForgotPasswordForm } from "./ForgotPasswordForm";
import { useResetFlow } from "./resetFlow";

const push = vi.hoisted(() => vi.fn());
const api = vi.hoisted(() => ({ requestResetCode: vi.fn(), verifyResetCode: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("./passwordResetApi", () => api);

const send = async (email = "a@b.com") => {
  fireEvent.change(screen.getByLabelText("Email"), { target: { value: email } });
  fireEvent.click(screen.getByRole("button", { name: "Get OTP" }));
};
const box = (n: number) => screen.getByLabelText(`Digit ${n} of 6`);

describe("forgot password, as in the old admin", () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    push.mockReset();
    api.requestResetCode
      .mockReset()
      .mockResolvedValue({ message: "Your otp has been sent to your email." });
    api.verifyResetCode
      .mockReset()
      .mockResolvedValue({ user_id: 9, reset_token: "t0ken", message: "OTP verified." });
    useResetFlow.getState().clear();
  });
  afterEach(() => vi.useRealTimers());

  it("asks for the email in the old words", async () => {
    render(<ForgotPasswordForm />);
    fireEvent.click(screen.getByRole("button", { name: "Get OTP" }));
    expect(await screen.findByText("Email is required")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "nobody" } });
    fireEvent.blur(screen.getByLabelText("Email"));
    expect(await screen.findByText("Email must be a valid email address")).toBeInTheDocument();
    expect(api.requestResetCode).not.toHaveBeenCalled();
  });

  it("shows the server's answer for three seconds, then the six boxes", async () => {
    render(<ForgotPasswordForm />);
    await send();
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Your otp has been sent to your email.",
    );
    expect(screen.queryByLabelText("Digit 1 of 6")).toBeNull();
    await act(() => vi.advanceTimersByTimeAsync(3000));
    expect(box(1)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Verify OTP" })).toBeInTheDocument();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("shows a refusal in red and stays on the email step", async () => {
    api.requestResetCode.mockRejectedValue(new Error("This email is not registered."));
    render(<ForgotPasswordForm />);
    await send();
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("This email is not registered.");
    expect(alert).toHaveClass("alert-danger");
    expect(screen.getByLabelText("Email")).toBeInTheDocument();
  });

  async function reachCodeStep() {
    render(<ForgotPasswordForm />);
    await send();
    await screen.findByRole("alert");
    await act(() => vi.advanceTimersByTimeAsync(3000));
  }

  it("moves from box to box, steps back on Backspace, and takes only digits", async () => {
    await reachCodeStep();
    fireEvent.change(box(1), { target: { value: "x" } });
    expect(box(1)).toHaveValue("");
    fireEvent.change(box(1), { target: { value: "4" } });
    expect(box(1)).toHaveValue("4");
    expect(box(2)).toHaveFocus();
    fireEvent.keyDown(box(2), { key: "Backspace" }); // empty box: back to the one before, and empty it
    expect(box(1)).toHaveValue("");
    expect(box(1)).toHaveFocus();
  });

  it("asks to fill the code when it is not complete, and the message goes after three seconds", async () => {
    await reachCodeStep();
    fireEvent.change(box(1), { target: { value: "1" } });
    fireEvent.click(screen.getByRole("button", { name: "Verify OTP" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Please fill the OTP correctly!");
    expect(api.verifyResetCode).not.toHaveBeenCalled();
    await act(() => vi.advanceTimersByTimeAsync(3000));
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("a pasted code fills the boxes, is checked, and the new-password page opens after three seconds", async () => {
    await reachCodeStep();
    fireEvent.paste(box(1), { clipboardData: { getData: () => "123456" } });
    [1, 2, 3, 4, 5, 6].forEach((n) => expect(box(n)).toHaveValue(String(n)));
    fireEvent.click(screen.getByRole("button", { name: "Verify OTP" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("OTP verified.");
    expect(api.verifyResetCode).toHaveBeenCalledWith("a@b.com", "123456");
    expect(useResetFlow.getState()).toMatchObject({ userId: 9, resetToken: "t0ken" });
    expect(push).not.toHaveBeenCalled();
    await act(() => vi.advanceTimersByTimeAsync(3000));
    expect(push).toHaveBeenCalledWith("/reset-password/9");
  });

  it("a wrong code shows the server's words and empties the boxes", async () => {
    api.verifyResetCode.mockRejectedValue(new Error("Invalid OTP."));
    await reachCodeStep();
    fireEvent.paste(box(1), { clipboardData: { getData: () => "000000" } });
    fireEvent.click(screen.getByRole("button", { name: "Verify OTP" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Invalid OTP.");
    expect(box(1)).toHaveValue("");
    expect(push).not.toHaveBeenCalled();
  });
});
