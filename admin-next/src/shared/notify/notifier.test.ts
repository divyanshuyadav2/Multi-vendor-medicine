import { ApiError } from "@/core/api";
import { createNotifier, DEFAULT_ERROR_MESSAGE, errorMessage } from "./notifier";

describe("errorMessage", () => {
  it("reads ApiError, plain Error and backend error bodies", () => {
    expect(errorMessage(new ApiError("Unauthenticated.", 401))).toBe("Unauthenticated.");
    expect(errorMessage(new Error("boom"))).toBe("boom");
    expect(errorMessage({ message: "The email must be valid." })).toBe("The email must be valid.");
    expect(errorMessage("plain text")).toBe("plain text");
  });
  it("joins message arrays (validation lists)", () => {
    expect(errorMessage({ message: ["Name is required.", "Email is required."] })).toBe(
      "Name is required. Email is required.",
    );
  });
  it("falls back instead of showing a blank toast", () => {
    expect(errorMessage(undefined)).toBe(DEFAULT_ERROR_MESSAGE);
    expect(errorMessage(new Error("  "))).toBe(DEFAULT_ERROR_MESSAGE);
    expect(errorMessage({}, "Custom")).toBe("Custom");
  });
});

describe("createNotifier", () => {
  const make = () => {
    const toasts = { success: vi.fn(), error: vi.fn(), info: vi.fn() };
    const show = vi.fn();
    return { toasts, show, notifier: createNotifier(toasts as never, show) };
  };
  it("shows success and error as the pop-up the old admin used, with its titles", () => {
    const { toasts, show, notifier } = make();
    notifier.success("Saved");
    notifier.error(new ApiError("Nope", 500));
    expect(show).toHaveBeenNthCalledWith(1, { icon: "success", title: "Success!", text: "Saved" });
    expect(show).toHaveBeenNthCalledWith(2, { icon: "error", title: "Error!", text: "Nope" });
    expect(toasts.success).not.toHaveBeenCalled();
    expect(toasts.error).not.toHaveBeenCalled();
  });
  it("can name the pop-up, as the old Cancelled message did", () => {
    const { show, notifier } = make();
    notifier.info("Comment status update was cancelled.", "Cancelled");
    expect(show).toHaveBeenCalledWith({
      icon: "info",
      title: "Cancelled",
      text: "Comment status update was cancelled.",
    });
  });
  it("never shows an empty pop-up", () => {
    const { show, notifier } = make();
    notifier.error(undefined);
    expect(show).toHaveBeenCalledWith({
      icon: "error",
      title: "Error!",
      text: DEFAULT_ERROR_MESSAGE,
    });
  });
  it("keeps the corner message for what the old admin showed in its snackbar", () => {
    const { toasts, show, notifier } = make();
    notifier.toast.success("Order ID copied");
    notifier.toast.error(new ApiError("Nope", 500));
    notifier.toast.error(undefined);
    expect(toasts.success).toHaveBeenCalledWith("Order ID copied");
    expect(toasts.error).toHaveBeenCalledWith("Nope", { duration: 6000 });
    expect(toasts.error).toHaveBeenCalledWith(DEFAULT_ERROR_MESSAGE, { duration: 6000 });
    expect(show).not.toHaveBeenCalled();
  });
});
