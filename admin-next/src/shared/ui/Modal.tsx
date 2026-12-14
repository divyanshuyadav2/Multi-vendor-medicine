"use client";

import { useT } from "@/core/i18n";
import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { cn } from "@/shared/utils/cn";

const SIZES = {
  sm: "max-w-sm",
  md: "max-w-lg",
  wide: "max-w-2xl",
  lg: "max-w-3xl",
  xl: "max-w-5xl",
} as const;

export interface ModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  size?: keyof typeof SIZES;
  /**
   * `card` is the compact pop-up. `sheet` is the old admin's detail window: a header bar with a line under it and a
   * big close button, a scrolling body, and the buttons in a bar of their own at the bottom.
   */
  variant?: "card" | "sheet";
  /** For `sheet`: draw the lines under the header and over the buttons (default). The product pop-up has none. */
  divided?: boolean;
  /** Buttons row, right aligned. */
  footer?: React.ReactNode;
  children?: React.ReactNode;
}

/** The one dialog shell (replaces the MatDialog pop-ups). Focus trap, Escape and backdrop click come from Radix. */
export function Modal({
  open,
  onOpenChange,
  title,
  description,
  size = "md",
  variant = "card",
  divided = true,
  footer,
  children,
}: ModalProps) {
  const t = useT();
  const sheet = variant === "sheet";
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50" />
        <Dialog.Content
          // The title labels the dialog. With no description, opt out of Radix's missing-description warning.
          {...(description ? {} : { "aria-describedby": undefined })}
          className={cn(
            "fixed left-1/2 top-1/2 z-50 max-h-[90vh] w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 rounded-lg border border-border bg-surface shadow-pop outline-none",
            sheet ? "flex flex-col overflow-hidden" : "overflow-y-auto p-6",
            SIZES[size],
          )}
        >
          <div
            className={cn(sheet && cn("shrink-0 px-7 py-5", divided && "border-b border-border"))}
          >
            <Dialog.Title
              className={cn("pr-10 font-semibold text-heading", sheet ? "text-xl" : "pr-8 text-lg")}
            >
              {t(title)}
            </Dialog.Title>
            {description && (
              <Dialog.Description className="mt-1 text-muted">{t(description)}</Dialog.Description>
            )}
          </div>
          {children && (
            <div className={cn(sheet ? "min-h-0 flex-1 overflow-y-auto px-7 py-5" : "mt-4")}>
              {children}
            </div>
          )}
          {footer && (
            <div
              className={cn(
                "flex justify-end gap-2",
                sheet ? cn("shrink-0 px-7 py-4", divided && "border-t border-border") : "mt-6",
              )}
            >
              {footer}
            </div>
          )}
          <Dialog.Close
            aria-label={t("Close")}
            className={cn(
              "absolute rounded-md p-1 text-muted hover:bg-surface-muted hover:text-foreground",
              sheet ? "right-5 top-4 text-heading" : "right-4 top-4",
            )}
          >
            <X className={sheet ? "size-7" : "size-4"} />
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
