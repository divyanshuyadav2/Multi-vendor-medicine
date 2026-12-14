'use client';

import { useState } from 'react';
import { initial } from '@/lib/format';
import { cn } from '@/lib/cn';

/** Round profile picture that falls back to the name's initial, or "?" (also if the image fails). */
export function Avatar({ src, name, className }: { src?: string | null; name?: string | null; className?: string }) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = !!src && src !== failedSrc;

  return (
    <span className={cn('grid size-11 shrink-0 place-items-center overflow-hidden rounded-full bg-[#346186] text-lg font-semibold text-white', className)}>
      {showImage ? (
        // Remote profile URLs come from arbitrary hosts, so next/image isn't used here.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" className="size-full object-cover" onError={() => setFailedSrc(src)} />
      ) : (
        // Angular shows "?" when there's no name yet.
        <span aria-hidden>{initial(name)}</span>
      )}
    </span>
  );
}
