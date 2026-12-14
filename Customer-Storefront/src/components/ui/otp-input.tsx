'use client';

import { useRef, type ClipboardEvent, type KeyboardEvent } from 'react';
import { cn } from '@/lib/cn';
import { useT } from '@/i18n/i18n-provider';

interface OtpInputProps {
  value: string;
  onChange: (value: string) => void;
  length?: number;
  invalid?: boolean;
  disabled?: boolean;
  autoFocus?: boolean;
  /** Accessible name for the group, e.g. "One-time password". */
  label?: string;
}

/** Digit-per-box one-time-password input with paste and keyboard support. */
export function OtpInput({ value, onChange, length = 6, invalid, disabled, autoFocus, label = 'One-time password' }: OtpInputProps) {
  const t = useT();
  const inputs = useRef<(HTMLInputElement | null)[]>([]);
  const digits = Array.from({ length }, (_, i) => value[i] ?? '');

  const focusBox = (index: number) => {
    inputs.current[Math.max(0, Math.min(index, length - 1))]?.focus();
  };

  const writeAt = (index: number, chars: string) => {
    const next = digits.slice();
    for (let i = 0; i < chars.length && index + i < length; i++) {
      next[index + i] = chars[i];
    }
    onChange(next.join('').slice(0, length));
    focusBox(index + chars.length);
  };

  const handleKeyDown = (index: number, event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Backspace' && !digits[index] && index > 0) {
      event.preventDefault();
      const next = digits.slice();
      next[index - 1] = '';
      onChange(next.join(''));
      focusBox(index - 1);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      focusBox(index - 1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      focusBox(index + 1);
    }
  };

  const handlePaste = (index: number, event: ClipboardEvent<HTMLInputElement>) => {
    const pasted = event.clipboardData.getData('text').replace(/\D/g, '');
    if (!pasted) return;
    event.preventDefault();
    writeAt(index, pasted);
  };

  return (
    <div role="group" aria-label={label} className="flex justify-center gap-2">
      {digits.map((digit, index) => (
        <input
          key={index}
          ref={(el) => {
            inputs.current[index] = el;
          }}
          value={digit}
          inputMode="numeric"
          autoComplete={index === 0 ? 'one-time-code' : 'off'}
          maxLength={1}
          disabled={disabled}
          autoFocus={autoFocus && index === 0}
          aria-label={`${t('Digit')} ${index + 1} ${t('of')} ${length}`}
          aria-invalid={invalid || undefined}
          onChange={(event) => {
            const char = event.target.value.replace(/\D/g, '').slice(-1);
            if (char) {
              writeAt(index, char);
            } else {
              const next = digits.slice();
              next[index] = '';
              onChange(next.join(''));
            }
          }}
          onKeyDown={(event) => handleKeyDown(index, event)}
          onPaste={(event) => handlePaste(index, event)}
          onFocus={(event) => event.target.select()}
          className={cn(
            // Angular (ng-otp-input): 50px boxes, 32px digits, dark border when focused.
            'size-[50px] rounded border border-[#c5c5c5] bg-white text-center text-[32px] text-black',
            'focus:border-black focus:outline-none aria-invalid:border-danger',
          )}
        />
      ))}
    </div>
  );
}
