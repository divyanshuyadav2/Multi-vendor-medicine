"use client";

import { CALLING_CODES } from "@/shared/data/callingCodes";
import { NativeSelect } from "@/shared/ui/NativeSelect";
import { NumberInput } from "./NumberInput";

/**
 * Port of `app-dialing-code` plus the phone field it sits next to: a calling-code picker and a
 * digits-only number. The code and the number are separate values, as in the Angular forms.
 */
export function PhoneInput({
  dialCode,
  onDialCodeChange,
  disabled,
  maxLength = 15,
  ...numberProps
}: {
  dialCode: string;
  onDialCodeChange: (dialCode: string) => void;
} & Omit<React.ComponentProps<typeof NumberInput>, "type">) {
  return (
    <div className="flex gap-2">
      <NativeSelect
        // The surrounding <Field> label belongs to the number input, so the code picker opts out of the
        // field's id (otherwise two elements share one id and the label points at the wrong one).
        id={undefined}
        className="min-w-[7.5rem]"
        aria-label="Country calling code"
        value={dialCode}
        disabled={disabled}
        onChange={(e) => onDialCodeChange(e.target.value)}
      >
        {CALLING_CODES.map((c) => (
          <option key={c.code} value={c.dial_code} title={c.name}>
            {c.code} {c.dial_code}
          </option>
        ))}
      </NativeSelect>
      <NumberInput maxLength={maxLength} disabled={disabled} {...numberProps} />
    </div>
  );
}
