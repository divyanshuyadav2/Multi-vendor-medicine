'use client';

import { useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { useT } from '@/i18n/i18n-provider';
import { cn } from '@/lib/cn';

/**
 * − [n] + with limits. Hitting a limit calls `onLimit` (to explain why)
 * instead of silently doing nothing; typed values are clamped on blur.
 */
export function QuantityStepper({
  value,
  min,
  max,
  onChange,
  onLimit,
  disabled,
  className,
}: {
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
  onLimit?: (limit: 'min' | 'max') => void;
  disabled?: boolean;
  className?: string;
}) {
  const t = useT();
  const [draft, setDraft] = useState<string | null>(null);

  const step = (delta: number) => {
    const next = value + delta;
    if (next < min) return onLimit?.('min');
    if (next > max) return onLimit?.('max');
    onChange(next);
  };

  const commit = () => {
    if (draft === null) return;
    const typed = Number.parseInt(draft, 10);
    setDraft(null);
    if (Number.isNaN(typed)) return;
    if (typed < min) onLimit?.('min');
    if (typed > max) onLimit?.('max');
    onChange(Math.min(max, Math.max(min, typed)));
  };

  const button = 'grid size-9 cursor-pointer place-items-center text-ink hover:bg-neutral-100 disabled:cursor-not-allowed disabled:opacity-40';
  return (
    <div className={cn('inline-flex items-center rounded-sm border border-[#ccc] bg-white', className)}>
      <button
        type="button"
        onClick={() => step(-1)}
        disabled={disabled}
        aria-label={t('Decrease quantity')}
        title={`${t('Minimum quantity is')} ${min}`}
        className={button}
      >
        <Minus className="size-4" aria-hidden />
      </button>
      <input
        type="number"
        inputMode="numeric"
        aria-label={t('Quantity')}
        min={min}
        max={max}
        disabled={disabled}
        value={draft ?? value}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => event.key === 'Enter' && commit()}
        className="h-9 w-12 [appearance:textfield] border-x border-[#ccc] text-center text-sm [&::-webkit-inner-spin-button]:appearance-none"
      />
      <button
        type="button"
        onClick={() => step(1)}
        disabled={disabled}
        aria-label={t('Increase quantity')}
        title={`${t('Maximum quantity is')} ${max}`}
        className={button}
      >
        <Plus className="size-4" aria-hidden />
      </button>
    </div>
  );
}
