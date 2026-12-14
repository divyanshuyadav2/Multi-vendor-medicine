import { tNow } from "@/core/i18n";
import { toast } from "sonner";
import { useAlertStore } from "./alertStore";
import type { AlertItem } from "./alertStore";

/** A message with no pop-up around it: the small corner message of the old admin's snackbar. */
export interface Toasts {
  success(message: unknown): void;
  error(message: unknown): void;
  info(message: unknown): void;
}

/**
 * What features depend on. The toast library is an implementation detail (Dependency Inversion).
 * `success`, `error` and `info` raise the pop-up the old admin showed (SweetAlert) with the message under a title;
 * `toast` is for what the old admin showed in its snackbar (a copied id, a file that is too big, a bulk upload).
 */
export interface Notifier extends Toasts {
  success(message: unknown, title?: string): void;
  error(message: unknown, title?: string): void;
  info(message: unknown, title?: string): void;
  toast: Toasts;
}

/** Errors stay longer than the 3s default so they can be read. */
const ERROR_DURATION_MS = 6000;

export const DEFAULT_ERROR_MESSAGE = "Something went wrong. Please try again.";

/**
 * Turns whatever a call site has (an ApiError, a backend error body, a string, undefined) into text.
 * Angular passed `err.message` straight to the snackbar, which showed a blank toast when it was
 * missing. This removes the 20+ copies of that line's edge cases.
 */
export function errorMessage(error: unknown, fallback: string = DEFAULT_ERROR_MESSAGE): string {
  const message =
    error instanceof Error || (typeof error === "object" && error !== null)
      ? (error as { message?: unknown }).message
      : error;
  return toText(message) ?? fallback;
}

function toText(value: unknown): string | null {
  if (typeof value === "string") return value.trim() || null;
  if (Array.isArray(value)) return value.map(toText).filter(Boolean).join(" ") || null;
  return null;
}

type ToastFns = Pick<typeof toast, "success" | "error" | "info">;
type ShowAlert = (alert: Omit<AlertItem, "id">) => void;

function createToasts(toasts: ToastFns): Toasts {
  return {
    success: (message) => void toasts.success(tNow(toText(message) ?? "Done.")),
    error: (message) =>
      void toasts.error(tNow(errorMessage(message)), { duration: ERROR_DURATION_MS }),
    info: (message) => void toasts.info(tNow(toText(message) ?? "")),
  };
}

export function createNotifier(
  toasts: ToastFns,
  show: ShowAlert = (alert) => useAlertStore.getState().show(alert),
): Notifier {
  return {
    success: (message, title = "Success!") =>
      show({ icon: "success", title, text: toText(message) ?? "Done." }),
    error: (message, title = "Error!") =>
      show({ icon: "error", title, text: errorMessage(message) }),
    info: (message, title = "Info") =>
      show({ icon: "info", title, text: toText(message) ?? undefined }),
    toast: createToasts(toasts),
  };
}

/** Replaces Angular `Swal.fire(...)` (`notify.success`, `notify.error`) and `SnackbarService.notify` (`notify.toast`). */
export const notify: Notifier = createNotifier(toast);
