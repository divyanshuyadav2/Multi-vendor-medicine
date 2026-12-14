"use client";

import { Input } from "@/shared/ui/Input";
import { digitsOnly } from "./digitsOnly";

/**
 * Digits-only text input. Unlike the Angular directive (which blocked keystrokes), this also cleans
 * pasted text and mobile keyboards. Works with `register()` and as a controlled input.
 *
 * `maxLength` is applied AFTER removing non-digits. The HTML `maxlength` attribute is deliberately not
 * used: it cuts pasted text by raw characters first, so "(987) 654-3210" would lose digits.
 */
export function NumberInput({
  maxLength,
  onChange,
  ...props
}: Omit<React.ComponentProps<typeof Input>, "type">) {
  return (
    <Input
      type="text"
      inputMode="numeric"
      autoComplete="off"
      onChange={(e) => {
        e.target.value = digitsOnly(e.target.value, maxLength);
        onChange?.(e);
      }}
      {...props}
    />
  );
}
