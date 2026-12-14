"use client";

import { Camera, X } from "lucide-react";
import { useState } from "react";
import { Field } from "@/shared/forms/Field";
import { useApiMutation } from "@/shared/hooks/useApiMutation";
import { Button } from "@/shared/ui/Button";
import { Input } from "@/shared/ui/Input";
import { Modal } from "@/shared/ui/Modal";
import { ORDERS_KEY, verifyPickupCode } from "./api";
import { useQrScanner } from "./useQrScanner";

/**
 * Hands over a self pickup order: the customer shows a six digit code (or a QR code with it) and the admin types or
 * scans it. A right code marks the order delivered (Angular's "Verify OTP – Self Pickup" pop-up).
 */
export function PickupCodeDialog({
  orderId,
  onClose,
}: {
  /** The custom order id being handed over; null keeps the dialog closed. */
  orderId: string | null;
  onClose: () => void;
}) {
  const [code, setCode] = useState("");
  const { attachVideo, scanning, error, toggle, stop } = useQrScanner(setCode);
  const close = () => {
    stop();
    setCode("");
    onClose();
  };
  const verify = useApiMutation({
    run: verifyPickupCode,
    refresh: [[ORDERS_KEY]],
    feedback: "toast",
    onDone: close,
  });

  return (
    <Modal
      open={orderId !== null}
      onOpenChange={(open) => !open && close()}
      title="Verify OTP – Self Pickup"
      description="Enter the 6-digit OTP shared by the customer or scan their QR code."
      footer={
        <>
          <Button variant="outline" onClick={close}>
            Cancel
          </Button>
          <Button
            disabled={code.length !== 6 || verify.isPending}
            onClick={() => orderId && verify.mutate({ orderId, otp: code })}
          >
            Confirm
          </Button>
        </>
      }
    >
      <Field label="OTP" error={error}>
        <div className="flex gap-2">
          <Input
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder="Enter 6-digit OTP"
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
          />
          <Button
            variant="outline"
            aria-label={scanning ? "Stop scanning" : "Scan QR code"}
            onClick={toggle}
          >
            {scanning ? <X className="size-4" /> : <Camera className="size-4" />}
          </Button>
        </div>
      </Field>
      {scanning && (
        <div className="mt-3">
          <video ref={attachVideo} autoPlay playsInline muted className="w-full rounded-md" />
          <p className="mt-1 text-center text-xs text-muted">Point camera at QR code</p>
        </div>
      )}
    </Modal>
  );
}
