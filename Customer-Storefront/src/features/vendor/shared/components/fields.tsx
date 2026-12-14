'use client';

import type { ComponentProps, CSSProperties, ReactNode } from 'react';
import { useController, type Control, type FieldPathByValue, type FieldValues } from 'react-hook-form';
import { PhoneInput } from '@/components/form/phone-input';
import { useT } from '@/i18n/i18n-provider';
import { cn } from '@/lib/cn';

/** Red exclamation icon drawn inside invalid controls. */
const INVALID_ICON =
  "url(\"data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' fill='none' stroke='%23dc3545' viewBox='0 0 12 12'%3e%3ccircle cx='6' cy='6' r='4.5'/%3e%3cpath stroke-linejoin='round' d='M5.8 3.6h.4L6 6.5z'/%3e%3ccircle cx='6' cy='8.2' r='.6' fill='%23dc3545' stroke='none'/%3e%3c/svg%3e\")";

function invalidStyle(invalid: boolean | undefined, select = false): CSSProperties | undefined {
  if (!invalid) return undefined;
  return {
    backgroundImage: INVALID_ICON,
    backgroundRepeat: 'no-repeat',
    // Selects keep room for their native arrow.
    backgroundPosition: select ? 'right calc(1em + 0.1875rem) center' : 'right 7.875px center',
    backgroundSize: '15.75px 15.75px',
  };
}

/** The 50px-tall, 16px-text control of every sign-up screen. */
const vendorControlClass = cn(
  'block h-[50px] w-full rounded-[2.5px] border border-line bg-white p-3 text-base leading-6 text-[#495057]',
  'placeholder:text-[#6c757d] focus:border-brand-focus focus:outline-none',
);

/** The dial-code box of PhoneInput, sized to sit next to these 50px fields. */
const vendorDialClass =
  'h-[50px] justify-center gap-1.5 rounded-[3px] border-[#adb1b8] border-b-[#8d9096] from-[#f7f8fa] to-[#e7e9ec] px-3 text-sm text-[#111]';

interface ControlProps {
  /** Shows the red exclamation icon and sets aria-invalid. */
  invalid?: boolean;
}

export function VendorInput({ invalid, className, style, ...props }: ComponentProps<'input'> & ControlProps) {
  return (
    <input
      aria-invalid={invalid || undefined}
      className={cn(vendorControlClass, 'read-only:bg-[#e9ecef]', className)}
      style={{ ...invalidStyle(invalid), ...style }}
      {...props}
    />
  );
}

export function VendorSelect({ invalid, className, ...props }: ComponentProps<'select'> & ControlProps) {
  return (
    <select
      aria-invalid={invalid || undefined}
      className={cn(vendorControlClass, 'h-[47px] cursor-pointer', className)}
      style={invalidStyle(invalid, true)}
      {...props}
    />
  );
}

export function VendorLabel({ htmlFor, className, children }: { htmlFor?: string; className?: string; children: ReactNode }) {
  return (
    <label htmlFor={htmlFor} className={cn('mb-[3px] inline-block text-[15px] leading-5 tracking-[0.5px] text-ink', className)}>
      {children}
    </label>
  );
}

/** A validation message; `message` is the untranslated key (schemas hold the English text). */
export function VendorError({ message }: { message?: string }) {
  const t = useT();
  if (!message) return null;
  return (
    <p role="alert" className="text-[15px] leading-5 text-danger">
      {t(message)}
    </p>
  );
}

/** Form-group margins: 10px below, and also above on the entry screens. */
const SPACING = { both: 'my-2.5', bottom: 'mb-2.5', none: '' } as const;

interface VendorFieldProps {
  label?: ReactNode;
  htmlFor?: string;
  /** Untranslated validation message. */
  error?: string;
  spacing?: keyof typeof SPACING;
  className?: string;
  children: ReactNode;
}

/** Label + control + error. */
export function VendorField({ label, htmlFor, error, spacing = 'bottom', className, children }: VendorFieldProps) {
  return (
    <div className={cn(SPACING[spacing], className)}>
      {label && <VendorLabel htmlFor={htmlFor}>{label}</VendorLabel>}
      {children}
      <VendorError message={error} />
    </div>
  );
}

type SelectOption = string | { value: string; label: string };

const optionValue = (option: SelectOption) => (typeof option === 'string' ? option : option.value);
const optionLabel = (option: SelectOption) => (typeof option === 'string' ? option : option.label);

/** How the empty first option behaves: not listed once a value is picked, listed but greyed, or an ordinary choice. */
const PLACEHOLDER_MODES = {
  hidden: { disabled: true, hidden: true },
  disabled: { disabled: true },
  plain: {},
} as const;

interface VendorFormSelectProps<T extends FieldValues> extends Omit<VendorFieldProps, 'htmlFor' | 'error' | 'children'> {
  control: Control<T>;
  name: FieldPathByValue<T, string>;
  id: string;
  options: readonly SelectOption[];
  /** Translated text of the empty first option (left out for a select without one). */
  placeholder?: string;
  placeholderMode?: keyof typeof PLACEHOLDER_MODES;
  /** Runs after the value changed, e.g. to clear the fields that depend on it. */
  onValueChange?: (value: string) => void;
  /** Lists the saved value when the loaded options don't contain it, so it still shows. */
  keepCurrent?: boolean;
}

/**
 * A select bound to a form field, with its label and error. Controlled, so a
 * value set before its options exist still shows once they load.
 */
export function VendorFormSelect<T extends FieldValues>({
  control,
  name,
  id,
  options,
  placeholder,
  placeholderMode = 'hidden',
  onValueChange,
  keepCurrent,
  ...fieldProps
}: VendorFormSelectProps<T>) {
  const {
    field: { ref, value, onChange, onBlur },
    fieldState,
  } = useController({ control, name });
  const listed = keepCurrent && value && !options.some((option) => optionValue(option) === value) ? [value, ...options] : options;

  return (
    <VendorField htmlFor={id} error={fieldState.error?.message} {...fieldProps}>
      <VendorSelect
        id={id}
        name={name}
        ref={ref}
        value={value}
        onChange={(event) => {
          onChange(event.target.value);
          onValueChange?.(event.target.value);
        }}
        onBlur={onBlur}
        invalid={Boolean(fieldState.error)}
      >
        {placeholder !== undefined && (
          <option value="" {...PLACEHOLDER_MODES[placeholderMode]}>
            {placeholder}
          </option>
        )}
        {listed.map((option) => (
          <option key={optionValue(option)} value={optionValue(option)}>
            {optionLabel(option)}
          </option>
        ))}
      </VendorSelect>
    </VendorField>
  );
}

interface VendorPhoneFieldProps<T extends FieldValues> {
  control: Control<T>;
  name: FieldPathByValue<T, string>;
  /** The field holding the dial code. */
  dialName: FieldPathByValue<T, string>;
  id: string;
  label: ReactNode;
  maxLength: number;
}

/** Dial code + mobile number bound to two form fields. */
export function VendorPhoneField<T extends FieldValues>({ control, name, dialName, id, label, maxLength }: VendorPhoneFieldProps<T>) {
  const t = useT();
  const {
    field: { ref, value, onChange, onBlur },
    fieldState,
  } = useController({ control, name });
  const {
    field: { value: dialCode, onChange: onDialCodeChange },
  } = useController({ control, name: dialName });
  return (
    <VendorField label={label} htmlFor={id} error={fieldState.error?.message}>
      <PhoneInput
        id={id}
        name={name}
        ref={ref}
        value={value}
        onChange={onChange}
        onBlur={onBlur}
        dialCode={dialCode}
        onDialCodeChange={onDialCodeChange}
        maxLength={maxLength}
        placeholder={t('Mobile number')}
        aria-invalid={Boolean(fieldState.error) || undefined}
        className={vendorControlClass}
        dialClassName={vendorDialClass}
        gapClassName="gap-[2%]"
      />
    </VendorField>
  );
}

/** Bold section caption, e.g. "Permanent Address". */
export function VendorSection({ children }: { children: ReactNode }) {
  return (
    <div className="mb-2.5">
      <VendorLabel>
        <strong className="font-bold">{children}</strong>
      </VendorLabel>
    </div>
  );
}

/** A 15px box drawn beside the label, blue when ticked. */
export function VendorCheckbox({ id, label, ...props }: Omit<ComponentProps<'input'>, 'type'> & { id: string; label: ReactNode }) {
  return (
    <div className="relative min-h-[15px] pl-[15px]">
      <input id={id} type="checkbox" className="peer absolute top-0 left-0 h-[12.5px] w-2.5 opacity-0" {...props} />
      <span
        aria-hidden
        className="pointer-events-none absolute top-[2.5px] left-0 size-[15px] rounded-[2.5px] border border-[#adb5bd] bg-white peer-checked:border-[#007bff] peer-checked:bg-[#007bff] peer-focus-visible:shadow-[0_0_0_2px_rgba(0,123,255,0.25)]"
      />
      <svg aria-hidden viewBox="0 0 8 8" className="pointer-events-none absolute top-[6px] left-[3.5px] hidden size-2 peer-checked:block">
        <path fill="#fff" d="M6.564.75l-3.59 3.612-1.538-1.55L0 4.26l2.974 2.99L8 2.193z" />
      </svg>
      <label htmlFor={id} className="mb-[3px] inline-block cursor-pointer pl-1.5 text-[15px] leading-5 tracking-[0.5px] text-ink">
        {label}
      </label>
    </div>
  );
}

/** One column on phones, two from 992px. */
export function VendorRow({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn('grid grid-cols-1 gap-x-[30px] lg:grid-cols-2', className)}>{children}</div>;
}

/** Orange primary button (grey when disabled). */
const vendorButtonClass = cn(
  'inline-flex h-[42.5px] w-full cursor-pointer items-center justify-center gap-2 rounded-[1.25px] bg-brand-orange px-[15px] py-2.5',
  'text-[15px] leading-[22.5px] font-semibold text-white shadow-[0_2px_5px_0_rgba(0,0,0,0.16),0_2px_10px_0_rgba(0,0,0,0.12)]',
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-focus',
  'disabled:cursor-default disabled:bg-line disabled:opacity-65',
);

export function VendorButton({ className, type = 'button', ...props }: ComponentProps<'button'>) {
  return <button type={type} className={cn(vendorButtonClass, className)} {...props} />;
}
