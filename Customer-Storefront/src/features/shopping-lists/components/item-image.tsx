'use client';

import { useState } from 'react';
import { cn } from '@/lib/cn';

const FALLBACK = '/images/shopping-list/shoping-list.png';

/** A product image from the API bucket, with Angular's list placeholder when it is missing or fails. */
export function ItemImage({ src, alt, className }: { src: string | null; alt: string; className?: string }) {
  const [failed, setFailed] = useState(false);
  const url = !src || failed ? FALLBACK : src;
  return (
    <span className={cn('grid shrink-0 place-items-center overflow-hidden rounded border border-[#eee] bg-white p-1', className)}>
      {/* eslint-disable-next-line @next/next/no-img-element -- product images come from the API bucket */}
      <img
        src={url}
        alt={alt}
        loading="lazy"
        onError={() => setFailed(true)}
        className={cn('max-h-full max-w-full object-contain', url === FALLBACK && 'w-7')}
      />
    </span>
  );
}
