"use client";

import { useRef } from "react";

export const OTP_LENGTH = 6;

/**
 * The six boxes of the code, as in the old admin: one digit each, the cursor moves on by itself, Backspace steps back,
 * and a pasted 6 digit code fills all of them. `digits` always has six entries ("" for an empty box).
 */
export function OtpBoxes({
  digits,
  onChange,
}: {
  digits: string[];
  onChange: (digits: string[]) => void;
}) {
  const boxes = useRef<(HTMLInputElement | null)[]>([]);
  const focus = (index: number) => boxes.current[index]?.focus();
  const set = (index: number, value: string) =>
    onChange(digits.map((d, i) => (i === index ? value : d)));

  return (
    <div className="otp-container">
      {digits.map((digit, index) => (
        <input
          key={index}
          ref={(el) => {
            boxes.current[index] = el;
          }}
          type="text"
          inputMode="numeric"
          autoComplete={index === 0 ? "one-time-code" : "off"}
          maxLength={1}
          value={digit}
          aria-label={`Digit ${index + 1} of ${OTP_LENGTH}`}
          className="form-control otp-input"
          onChange={(e) => {
            const value = e.target.value;
            if (value === "") return set(index, "");
            if (/^[0-9]$/.test(value)) {
              set(index, value);
              if (index < OTP_LENGTH - 1) focus(index + 1);
            }
          }}
          onKeyDown={(e) => {
            if (e.key !== "Backspace") return;
            if (digit) {
              set(index, "");
            } else if (index > 0) {
              e.preventDefault();
              set(index - 1, "");
              focus(index - 1);
            }
          }}
          onPaste={(e) => {
            e.preventDefault();
            const pasted = e.clipboardData.getData("text").trim();
            if (new RegExp(`^[0-9]{${OTP_LENGTH}}$`).test(pasted)) {
              onChange(pasted.split(""));
              focus(OTP_LENGTH - 1);
            }
          }}
        />
      ))}
    </div>
  );
}
