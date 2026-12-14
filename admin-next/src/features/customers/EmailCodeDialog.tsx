"use client";

import { useState } from "react";
import { Field } from "@/shared/forms/Field";
import { useApiMutation } from "@/shared/hooks/useApiMutation";
import { Button } from "@/shared/ui/Button";
import { Input } from "@/shared/ui/Input";
import { Modal } from "@/shared/ui/Modal";
import { confirmCustomerEmail, CUSTOMERS_KEY, resendCustomerEmailCode } from "./api";

/**
 * Asks for the code that was sent to a customer's new email (Angular's "OTP value" pop-up). The rest of the form is
 * already saved; the email only changes once the code is right. Cancelling leaves the old email.
 */
export function EmailCodeDialog({
  customerId,
  email,
  onClose,
}: {
  customerId: number;
  email: string | null;
  onClose: () => void;
}) {
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const confirm = useApiMutation({
    run: confirmCustomerEmail,
    refresh: [[CUSTOMERS_KEY]],
    onDone: onClose,
  });
  const resend = useApiMutation({ run: resendCustomerEmailCode });

  function submit() {
    if (!code.trim()) return setError("Please enter OTP.");
    setError("");
    if (email) confirm.mutate({ id: customerId, email, otp: code.trim() });
  }

  return (
    <Modal
      open={email !== null}
      onOpenChange={(open) => !open && onClose()}
      title="OTP value"
      description={`A code was sent to ${email ?? ""}. Enter it to change the email.`}
      footer={
        <>
          <Button
            variant="ghost"
            disabled={resend.isPending}
            onClick={() => email && resend.mutate({ id: customerId, email })}
          >
            Resend code
          </Button>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button disabled={confirm.isPending} onClick={submit}>
            Submit
          </Button>
        </>
      }
    >
      <Field label="Code" required error={error}>
        <Input
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
          onKeyDown={(e) => e.key === "Enter" && submit()}
        />
      </Field>
    </Modal>
  );
}
