'use client';

import Link from 'next/link';
import { useT } from '@/i18n/i18n-provider';
import { cn } from '@/lib/cn';

/** Up to `max` page numbers centred on the current page (ngb-pagination `rotate`). */
export function pageWindow(page: number, totalPages: number, max = 5) {
  const start = Math.max(1, Math.min(page - Math.floor(max / 2), totalPages - max + 1));
  const end = Math.min(totalPages, start + max - 1);
  return Array.from({ length: end - start + 1 }, (_, i) => start + i);
}

// Angular's global ngb-pagination look: borderless, active page orange and underlined.
const itemClassName = 'block px-[7.5px] py-[5px] text-[15px] leading-[18.75px] text-[#4f5860] hover:text-[#f58314]';

/** Page links. `hrefFor` builds the URL for a page, so pages are shareable and back-button friendly. */
export function Pagination({
  page,
  totalPages,
  hrefFor,
  className,
}: {
  page: number;
  totalPages: number;
  hrefFor: (page: number) => string;
  className?: string;
}) {
  const t = useT();
  if (totalPages <= 1) return null;

  const edge = (target: number, label: string, disabled: boolean) =>
    disabled ? (
      <span className={cn(itemClassName, 'cursor-not-allowed text-[#6c757d] opacity-70 hover:text-[#6c757d]')} aria-disabled>
        {label}
      </span>
    ) : (
      <Link href={hrefFor(target)} className={itemClassName} scroll>
        {label}
      </Link>
    );

  return (
    <nav aria-label={t('Pagination')} className={cn('flex justify-center', className)}>
      <ul className="flex flex-wrap items-center">
        <li>{edge(page - 1, t('Previous'), page <= 1)}</li>
        {pageWindow(page, totalPages).map((number) => (
          <li key={number}>
            <Link
              href={hrefFor(number)}
              aria-current={number === page ? 'page' : undefined}
              className={cn(itemClassName, number === page && 'border-b border-[#f58314] text-[#f58314]')}
            >
              {number}
            </Link>
          </li>
        ))}
        <li>{edge(page + 1, t('Next'), page >= totalPages)}</li>
      </ul>
    </nav>
  );
}
