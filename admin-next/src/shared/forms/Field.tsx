"use client";

import { useT } from "@/core/i18n";
import { createContext, useContext, useId } from "react";
import { cn } from "@/shared/utils/cn";

interface FieldControl {
  id: string;
  invalid: boolean;
  describedBy?: string;
}
const FieldContext = createContext<FieldControl | null>(null);

/**
 * Props a control (Input, Textarea, NativeSelect) gets when it sits inside a <Field>: its id (so the
 * label works), aria-invalid, and aria-describedby pointing at the hint or error. Empty outside a Field.
 */
export function useFieldControl() {
  const field = useContext(FieldContext);
  return field
    ? {
        id: field.id,
        "aria-invalid": field.invalid || undefined,
        "aria-describedby": field.describedBy,
      }
    : {};
}

/**
 * Label, control, hint and error message in one place. Angular repeated this block (label, red asterisk,
 * `invalid-tooltip`) in every form field.
 *
 *   <Field label="Email" required error={errors.email?.message}>
 *     <Input {...register("email")} />
 *   </Field>
 */
export function Field({
  label,
  error,
  hint,
  required,
  className,
  children,
}: {
  label: string;
  error?: string;
  hint?: string;
  required?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  const t = useT();
  const id = useId();
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const describedBy = error ? errorId : hint ? hintId : undefined;

  return (
    <FieldContext.Provider value={{ id, invalid: Boolean(error), describedBy }}>
      <div className={cn("space-y-1", className)}>
        <label htmlFor={id} className="block text-sm font-medium text-heading">
          {t(label)}
          {required && (
            <span className="text-danger" aria-hidden>
              {" "}
              *
            </span>
          )}
        </label>
        {children}
        {hint && !error && (
          <p id={hintId} className="text-xs text-muted">
            {t(hint)}
          </p>
        )}
        {error && (
          <p id={errorId} role="alert" className="text-xs text-danger">
            {t(error)}
          </p>
        )}
      </div>
    </FieldContext.Provider>
  );
}
