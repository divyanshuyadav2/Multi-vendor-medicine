"use client";

import { useT } from "@/core/i18n";
import * as Dialog from "@radix-ui/react-dialog";
import { cn } from "@/shared/utils/cn";

export type AlertIcon = "success" | "error" | "warning" | "info" | "question";

/** The colours SweetAlert2 draws its icons and buttons in, which the Angular admin showed. */
const ICON_COLOR: Record<AlertIcon, string> = {
  success: "#a5dc86",
  error: "#f27474",
  warning: "#f8bb86",
  info: "#3fc3ee",
  question: "#87adbd",
};
export const CONFIRM_COLOR = "#3085d6";
export const CANCEL_COLOR = "#d33";

const GLYPH: Partial<Record<AlertIcon, string>> = {
  warning: "!",
  info: "i",
  question: "?",
};

/** The big round icon of a SweetAlert: a ring with a tick, a cross, "!", "i" or "?" in it. */
export function AlertIconMark({ icon }: { icon: AlertIcon }) {
  const color = ICON_COLOR[icon];
  return (
    <div
      aria-hidden
      data-icon={icon}
      className="swal-icon mx-auto mb-3 mt-8 grid size-20 select-none place-items-center rounded-full border-4"
      style={{ borderColor: color, color }}
    >
      {icon === "success" && (
        <svg
          viewBox="0 0 24 24"
          className="size-12"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
        >
          <path d="M5 12.5l4.5 4.5L19 7.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
      {icon === "error" && (
        <svg
          viewBox="0 0 24 24"
          className="size-12"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
        >
          <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
        </svg>
      )}
      {GLYPH[icon] && <span className="text-5xl font-medium leading-none">{GLYPH[icon]}</span>}
    </div>
  );
}

/**
 * The pop-up of the Angular admin (SweetAlert2): dimmed page, a white box in the middle with a big icon, a title, the
 * message and coloured buttons under it. Used for the "Are you sure?" questions and for the result of an action.
 */
export function SweetAlertDialog({
  open,
  icon,
  title,
  text,
  confirmText = "OK",
  cancelText,
  confirmColor = CONFIRM_COLOR,
  cancelColor = CANCEL_COLOR,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  icon: AlertIcon;
  title: string;
  text?: string;
  confirmText?: string;
  /** Given, the pop-up asks a question and shows a second button. */
  cancelText?: string;
  confirmColor?: string;
  cancelColor?: string;
  onConfirm: () => void;
  /** Escape, a click outside and the cancel button. */
  onCancel: () => void;
}) {
  const t = useT();
  const asks = cancelText !== undefined;
  return (
    <Dialog.Root open={open} onOpenChange={(next) => !next && onCancel()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[70] bg-black/40" />
        <Dialog.Content
          {...(text ? {} : { "aria-describedby": undefined })}
          className={cn(
            "swal-popup fixed left-1/2 top-1/2 z-[70] w-[32em] max-w-[calc(100vw-2rem)] -translate-x-1/2 -translate-y-1/2",
            "rounded-[0.3125em] bg-surface p-5 pb-4 text-center text-foreground shadow-pop outline-none",
          )}
        >
          <AlertIconMark icon={icon} />
          <Dialog.Title className="px-4 pt-2 text-[1.875em] font-semibold leading-tight text-heading">
            {t(title)}
          </Dialog.Title>
          {text && (
            <Dialog.Description className="mx-4 mt-3 whitespace-pre-line break-words text-[1.125em] font-normal">
              {t(text)}
            </Dialog.Description>
          )}
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              autoFocus
              onClick={onConfirm}
              className="rounded px-[1.1em] py-[0.625em] text-base text-white shadow-none outline-none focus-visible:ring-4 focus-visible:ring-black/20"
              style={{ backgroundColor: confirmColor }}
            >
              {t(confirmText)}
            </button>
            {asks && (
              <button
                type="button"
                onClick={onCancel}
                className="rounded px-[1.1em] py-[0.625em] text-base text-white outline-none focus-visible:ring-4 focus-visible:ring-black/20"
                style={{ backgroundColor: cancelColor }}
              >
                {t(cancelText)}
              </button>
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
