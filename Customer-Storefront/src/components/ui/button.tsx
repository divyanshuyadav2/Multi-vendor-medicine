import type { ComponentProps } from 'react';
import { cn } from '@/lib/cn';
import { Spinner } from './spinner';

const VARIANTS = {
  primary: 'bg-linear-to-t from-brand-orange-dark to-brand-orange-light text-white hover:from-brand-orange hover:to-brand-orange',
  secondary: 'bg-brand-blue text-white shadow-md hover:shadow-lg',
  navy: 'bg-brand-navy text-white hover:bg-brand-navy/90',
  neutral: 'bg-neutral-200 text-neutral-600 shadow-md hover:shadow-lg',
  link: 'bg-transparent p-0 text-brand-blue underline-offset-2 hover:underline',
} as const;

export interface ButtonProps extends ComponentProps<'button'> {
  variant?: keyof typeof VARIANTS;
  fullWidth?: boolean;
  loading?: boolean;
}

export function Button({ variant = 'primary', fullWidth, loading, disabled, className, children, type = 'button', ...props }: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        'inline-flex cursor-pointer items-center justify-center gap-2 rounded-[1.25px] px-[15px] py-2.5 text-[15px] leading-[22.5px] font-semibold transition-all duration-300',
        'disabled:cursor-not-allowed disabled:opacity-65',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-focus',
        VARIANTS[variant],
        fullWidth && 'w-full',
        className,
      )}
      {...props}
    >
      {loading && <Spinner className="size-4" />}
      {children}
    </button>
  );
}
