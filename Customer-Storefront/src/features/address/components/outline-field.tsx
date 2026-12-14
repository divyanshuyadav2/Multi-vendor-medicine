import { cloneElement, useId, type ComponentProps, type ReactElement } from 'react';
import { cn } from '@/lib/cn';

/**
 * Angular Material "outline" form field look (mat-form-field appearance="outline"):
 * 51px box, 5px radius, rgba(0,0,0,.12) border, purple focus ring, red when invalid.
 */
export const outlineControlClassName = cn(
  'block h-[51px] w-full rounded-[5px] border border-black/12 bg-white px-2.5 text-sm text-[#282c3f] outline-none transition-[border-color,box-shadow]',
  'hover:border-black/87 focus:border-[#673ab7] focus:shadow-[inset_0_0_0_1px_#673ab7]',
  'aria-invalid:border-[#f44336] aria-invalid:shadow-[inset_0_0_0_1px_#f44336]',
  'disabled:cursor-default disabled:bg-white disabled:hover:border-black/12',
);

interface ControlProps {
  id?: string;
  className?: string;
  'aria-invalid'?: boolean;
  'aria-describedby'?: string;
}

interface OutlineFieldProps {
  label: string;
  /** Float the label on the border (value present). It also floats while focused. */
  filled: boolean;
  error?: string;
  multiline?: boolean;
  className?: string;
  /** E.g. to shift the label past a prefix such as the dial-code picker. */
  labelClassName?: string;
  children: ReactElement<ControlProps>;
}

export function OutlineField({ label, filled, error, multiline, className, labelClassName, children }: OutlineFieldProps) {
  const generatedId = useId();
  const id = children.props.id ?? generatedId;
  const errorId = error ? `${id}-error` : undefined;

  return (
    <div className={cn('group relative pt-1 pb-[3px]', className)}>
      {cloneElement(children, {
        id,
        'aria-invalid': error ? true : undefined,
        'aria-describedby': errorId,
        className: cn(outlineControlClassName, children.props.className),
      })}
      <label
        htmlFor={id}
        className={cn(
          'pointer-events-none absolute left-[7px] max-w-[calc(100%-14px)] truncate px-1 leading-[1.125] text-black/60 transition-all duration-150',
          'group-focus-within:top-1 group-focus-within:translate-y-[-50%] group-focus-within:bg-white group-focus-within:text-[10.5px] group-focus-within:text-[#673ab7]',
          filled ? 'top-1 -translate-y-1/2 bg-white text-[10.5px]' : multiline ? 'top-[17px] text-sm' : 'top-[29.5px] -translate-y-1/2 text-sm',
          error && 'text-[#f44336] group-focus-within:text-[#f44336]',
          labelClassName,
        )}
      >
        {label}
      </label>
      {error && (
        <p id={errorId} role="alert" className="mt-1 px-2.5 text-xs leading-4 text-[#f44336]">
          {error}
        </p>
      )}
    </div>
  );
}

/** Native select in the outline look; its label always floats, like mat-select showing "Select …". */
export function OutlineSelect({ label, error, className, children, ...props }: ComponentProps<'select'> & { label: string; error?: string }) {
  return (
    <OutlineField label={label} filled error={error} className={className}>
      <SelectControl {...props}>{children}</SelectControl>
    </OutlineField>
  );
}

function SelectControl({ className, children, ...props }: ComponentProps<'select'>) {
  return (
    <>
      <select {...props} className={cn(className, 'cursor-pointer appearance-none truncate pr-8 text-base text-black/87')}>
        {children}
      </select>
      {/* mat-select-arrow */}
      <span
        aria-hidden
        className="pointer-events-none absolute top-[29.5px] right-[15px] -translate-y-1/2 border-x-[5px] border-t-[5px] border-x-transparent border-t-black/54"
      />
    </>
  );
}
