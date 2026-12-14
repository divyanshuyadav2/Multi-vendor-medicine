import { Star } from 'lucide-react';
import { cn } from '@/lib/cn';

/** Five read-only stars, `value` rounded down (Angular showed whole stars). */
export function Stars({ value, className, label }: { value: number; className?: string; label?: string }) {
  const filled = Math.max(0, Math.min(5, Math.floor(value)));
  return (
    <span role="img" aria-label={label ?? `${filled} / 5`} className={cn('inline-flex gap-0.5', className)}>
      {Array.from({ length: 5 }, (_, i) => (
        <Star key={i} aria-hidden className={cn('size-[1em]', i < filled ? 'fill-[#ffa41c] text-[#ffa41c]' : 'fill-none text-[#c8c8c8]')} />
      ))}
    </span>
  );
}
