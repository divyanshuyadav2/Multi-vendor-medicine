'use client';

import { cloneElement, isValidElement, useId, type ReactElement, type ReactNode } from 'react';
import { useT } from '@/i18n/i18n-provider';
import { cn } from '@/lib/cn';

interface ControlProps {
  id?: string;
  'aria-invalid'?: boolean;
  'aria-describedby'?: string;
}

interface FormFieldProps {
  label: ReactNode;
  /** Validation message; also marks the control as invalid. */
  error?: string;
  hint?: ReactNode;
  required?: boolean;
  className?: string;
  /** A single input-like element. It receives id + aria wiring automatically. */
  children: ReactElement<ControlProps>;
}

/**
 * Label + control + error, with the accessibility attributes connected.
 * Replaces the repeated `form-group` / `*ngIf errors` markup from Angular.
 */
export function FormField({ label, error, hint, required, className, children }: FormFieldProps) {
  const generatedId = useId();
  const id = children.props.id ?? generatedId;
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;

  const control = isValidElement(children)
    ? cloneElement(children, {
        id,
        'aria-invalid': error ? true : undefined,
        'aria-describedby': [hintId, errorId].filter(Boolean).join(' ') || undefined,
      })
    : children;

  return (
    <div className={cn('mb-2.5', className)}>
      <label htmlFor={id} className="mb-[3px] block text-base leading-5 tracking-[0.5px] text-ink">
        {label}
        {required && <small className="text-[12.8px] text-ink">*</small>}
      </label>
      {control}
      {hint && (
        <p id={hintId} className="mt-1 text-sm text-neutral-600">
          {hint}
        </p>
      )}
      <FieldError id={errorId} message={error} />
    </div>
  );
}

/** Shows a validation message in the current language (schemas hold the English key). */
export function FieldError({ id, message }: { id?: string; message?: string }) {
  const t = useT();
  if (!message) return null;
  return (
    <p id={id} role="alert" className="mt-1 text-[15px] text-danger">
      {t(message)}
    </p>
  );
}
