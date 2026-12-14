'use client';

import { Star } from 'lucide-react';
import { useT } from '@/i18n/i18n-provider';
import { cn } from '@/lib/cn';

/**
 * Five clickable stars. Clicking a star sets the rating to it; clicking the
 * highest filled star again takes one star off (so a rating can go back to 0).
 */
export function StarRatingInput({ value, onChange, label }: { value: number; onChange: (rating: number) => void; label: string }) {
  const t = useT();
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex">
      {Array.from({ length: 5 }, (_, i) => {
        const filled = i < value;
        return (
          <button
            key={i}
            type="button"
            role="radio"
            aria-checked={value === i + 1}
            aria-label={`${i + 1} / 5 ${t('stars')}`}
            onClick={() => onChange(filled && value === i + 1 ? i : i + 1)}
            className="grid w-[35px] cursor-pointer place-items-center"
          >
            <Star aria-hidden className={cn('size-7 text-[#f58314]', filled && 'fill-[#f58314]')} strokeWidth={1.75} />
          </button>
        );
      })}
    </div>
  );
}
