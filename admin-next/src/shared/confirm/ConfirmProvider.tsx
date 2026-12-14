"use client";

import { createContext, useCallback, useContext, useState } from "react";
import { SweetAlertDialog } from "@/shared/notify/SweetAlertDialog";

export interface ConfirmOptions {
  title: string;
  text?: string;
  confirmText?: string;
  cancelText?: string;
  /** danger: red confirm (deletes). primary: neutral question. success: positive action. */
  tone?: "danger" | "primary" | "success";
}

/** Angular repeated this exact dialog in 9+ delete handlers. */
export const DELETE_CONFIRM: ConfirmOptions = {
  title: "Delete",
  text: "Are you sure you want to delete this?",
  confirmText: "Delete",
  tone: "danger",
};

type Confirm = (options: ConfirmOptions) => Promise<boolean>;
const ConfirmContext = createContext<Confirm | null>(null);

/** The icon of the question, as the old admin's SweetAlerts drew it. */
const TONES = {
  danger: { icon: "warning" },
  primary: { icon: "question" },
  success: { icon: "question" },
} as const;

/** Mount once near the root. Replaces `Swal.fire({ showCancelButton... }).then(result => ...)` (36 places). */
export function ConfirmProvider({ children }: { children: React.ReactNode }) {
  const [pending, setPending] = useState<{
    options: ConfirmOptions;
    resolve: (ok: boolean) => void;
  } | null>(null);

  const confirm = useCallback<Confirm>(
    (options) =>
      new Promise<boolean>((resolve) => {
        // A second request while one is open cancels the first.
        setPending((current) => {
          current?.resolve(false);
          return { options, resolve };
        });
      }),
    [],
  );

  const settle = (ok: boolean) => {
    pending?.resolve(ok);
    setPending(null);
  };

  const tone = TONES[pending?.options.tone ?? "primary"];
  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <SweetAlertDialog
        open={pending !== null}
        icon={tone.icon}
        title={pending?.options.title ?? ""}
        text={pending?.options.text}
        confirmText={pending?.options.confirmText ?? "OK"}
        cancelText={pending?.options.cancelText ?? "Cancel"}
        onConfirm={() => settle(true)}
        onCancel={() => settle(false)}
      />
    </ConfirmContext.Provider>
  );
}

/** `if (await confirm(DELETE_CONFIRM)) { ...delete... }` */
export function useConfirm(): Confirm {
  const confirm = useContext(ConfirmContext);
  if (!confirm) throw new Error("useConfirm must be used inside <ConfirmProvider>");
  return confirm;
}
