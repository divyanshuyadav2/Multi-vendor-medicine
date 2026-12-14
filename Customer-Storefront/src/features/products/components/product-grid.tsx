import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

/**
 * Wrapping row of product tiles, as Angular's results-base/product-base:
 * each tile is 23% wide with 10px side margins, full width at 480px and below.
 */
export function ProductGrid({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <ul className={cn('-mr-2.5 ml-[3px] flex flex-wrap', '[&>li]:mx-2.5 [&>li]:mb-[30px] [&>li]:w-[23%] max-[480px]:[&>li]:w-full', className)}>{children}</ul>
  );
}

/** Placeholder card while products load. */
export function ProductCardSkeleton() {
  return (
    <div aria-hidden className="h-[310px] animate-pulse rounded-[3px] border border-[#e2e2e2] p-5">
      <div className="h-[177px] rounded bg-neutral-200" />
      <div className="mt-4 h-3 w-12 rounded-full bg-neutral-200" />
      <div className="mt-3 h-4 w-4/5 rounded bg-neutral-200" />
      <div className="mt-3 h-4 w-1/3 rounded bg-neutral-200" />
    </div>
  );
}
