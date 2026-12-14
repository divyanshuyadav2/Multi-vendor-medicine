"use client";

import { SweetAlertDialog } from "./SweetAlertDialog";
import { useAlertStore } from "./alertStore";

/** Mount once in the root layout. Shows the pop-ups `notify` raises, one at a time, until each is closed with OK. */
export function AlertHost() {
  const current = useAlertStore((s) => s.queue[0]);
  const dismiss = useAlertStore((s) => s.dismiss);
  return (
    <SweetAlertDialog
      key={current?.id}
      open={current !== undefined}
      icon={current?.icon ?? "success"}
      title={current?.title ?? ""}
      text={current?.text}
      onConfirm={dismiss}
      onCancel={dismiss}
    />
  );
}
