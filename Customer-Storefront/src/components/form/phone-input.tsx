'use client';

import { useState, type ComponentProps } from 'react';
import { ChevronsUpDown } from 'lucide-react';
import { CALLING_CODES, DEFAULT_DIAL_CODE, type CallingCode } from '@/data/calling-codes';
import { useT } from '@/i18n/i18n-provider';
import { cn } from '@/lib/cn';
import { controlClassName } from '@/components/ui/input';

function findByDialCode(dialCode: string): CallingCode | undefined {
  return CALLING_CODES.find((c) => c.dial_code === dialCode);
}

interface PhoneInputProps extends Omit<ComponentProps<'input'>, 'type' | 'onChange' | 'value'> {
  value: string;
  onChange: (value: string) => void;
  dialCode: string;
  onDialCodeChange: (dialCode: string) => void;
  /** Extra classes for the dial-code box, e.g. a screen whose fields are taller. */
  dialClassName?: string;
  /** Gap between the dial code and the number (Angular screens varied). */
  gapClassName?: string;
}

/**
 * Dial-code picker + digits-only phone number (Angular: app-dialing-code +
 * appNumberOnlyInput). Tracks the selected country separately because
 * several countries share a dial code (+1, +7, ...).
 */
export function PhoneInput({
  value,
  onChange,
  dialCode,
  onDialCodeChange,
  className,
  dialClassName,
  gapClassName = 'gap-[5px]',
  id,
  disabled,
  ...inputProps
}: PhoneInputProps) {
  const t = useT();
  const [countryCode, setCountryCode] = useState(() => (findByDialCode(dialCode) ?? findByDialCode(DEFAULT_DIAL_CODE))?.code);
  let selected = CALLING_CODES.find((c) => c.code === countryCode);
  if (selected?.dial_code !== dialCode) {
    selected = findByDialCode(dialCode) ?? selected;
  }

  return (
    <div className={cn('flex', gapClassName)}>
      <div className="relative w-[100px] shrink-0">
        <span
          aria-hidden
          className={cn(
            controlClassName,
            'pointer-events-none flex items-center justify-between border-[#ced4da] bg-linear-to-b from-white to-[#e9ecef] pr-2 text-base text-black/87',
            dialClassName,
          )}
        >
          {selected ? `${selected.code} ${selected.dial_code}` : dialCode}
          <ChevronsUpDown className="size-3.5 text-neutral-500" />
        </span>
        <select
          aria-label={t('Country calling code')}
          disabled={disabled}
          value={selected?.code ?? ''}
          onChange={(event) => {
            const next = CALLING_CODES.find((c) => c.code === event.target.value);
            if (!next) return;
            setCountryCode(next.code);
            onDialCodeChange(next.dial_code);
          }}
          className="absolute inset-0 cursor-pointer opacity-0 disabled:cursor-not-allowed"
        >
          {CALLING_CODES.map((c) => (
            <option key={c.code} value={c.code}>
              {c.name} {c.dial_code}
            </option>
          ))}
        </select>
      </div>
      <input
        id={id}
        type="tel"
        inputMode="numeric"
        autoComplete="tel-national"
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value.replace(/\D/g, ''))}
        className={cn(controlClassName, className)}
        {...inputProps}
      />
    </div>
  );
}
