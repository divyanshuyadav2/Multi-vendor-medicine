import type { ComponentProps } from 'react';
import { cn } from '@/lib/cn';

/** Shared look for text-like controls (input, select). */
export const controlClassName = cn(
  'block h-12 w-full rounded-[2.5px] border border-line bg-white px-3 text-[15px] leading-[22.5px] text-[#495057]',
  'placeholder:text-neutral-500 focus:border-brand-focus focus:outline-none',
  'disabled:cursor-not-allowed disabled:bg-neutral-100',
  'aria-invalid:border-danger',
);

export function Input({ className, ...props }: ComponentProps<'input'>) {
  return <input className={cn(controlClassName, className)} {...props} />;
}

export function Select({ className, ...props }: ComponentProps<'select'>) {
  return <select className={cn(controlClassName, 'cursor-pointer', className)} {...props} />;
}
