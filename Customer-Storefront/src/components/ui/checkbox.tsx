import { useId, type ComponentProps, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

interface CheckboxProps extends Omit<ComponentProps<'input'>, 'type'> {
  label: ReactNode;
  description?: ReactNode;
}

export function Checkbox({ label, description, className, id, ...props }: CheckboxProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;

  return (
    <div className={cn('flex items-start', className)}>
      <input id={inputId} type="checkbox" className="mt-0.5 size-4 shrink-0 cursor-pointer accent-brand-orange" {...props} />
      <div>
        <label htmlFor={inputId} className="mb-[3px] block cursor-pointer pl-1.5 text-base leading-5 text-ink">
          {label}
        </label>
        {description && <span className="block text-sm text-text">{description}</span>}
      </div>
    </div>
  );
}
