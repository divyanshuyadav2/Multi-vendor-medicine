"use client";

import { notify } from "@/shared/notify/notifier";
import { Button } from "@/shared/ui/Button";

export function ToastDemo() {
  return (
    <>
      <Button
        variant="success"
        onClick={() => notify.success("Form details have been successfully updated.")}
      >
        Success toast
      </Button>
      <Button variant="danger" onClick={() => notify.error(new Error("Failed to upload image"))}>
        Error toast
      </Button>
      <Button variant="outline" onClick={() => notify.error(undefined)}>
        Error with no message
      </Button>
    </>
  );
}
