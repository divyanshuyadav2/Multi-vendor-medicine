'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useT } from '@/i18n/i18n-provider';
import { DAY_RANGES, PAGE_SIZES } from '../utils';

/** The list state lives in the URL (?sort_by=&page=&size=), as Angular kept sort_by there. */
export function useListParams() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const number = (key: string, fallback: number, allowed?: readonly number[]) => {
    const value = Number(params.get(key));
    return Number.isInteger(value) && value > 0 && (!allowed || allowed.includes(value)) ? value : fallback;
  };
  const days = number(
    'sort_by',
    30,
    DAY_RANGES.map((range) => range.value),
  );
  const pageSize = number('size', 10, PAGE_SIZES);
  const page = number('page', 1);

  const update = (changes: Record<string, number>) => {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(changes)) next.set(key, String(value));
    router.push(`${pathname}?${next}`, { scroll: false });
  };

  return {
    days,
    page,
    pageSize,
    setDays: (value: number) => update({ sort_by: value, page: 1 }),
    setPage: (value: number) => update({ page: value }),
    setPageSize: (value: number) => update({ size: value, page: 1 }),
  };
}

/** "Total-orders: N" and the "Sort By" day range (Angular .sort-box). */
export function ListToolbar({ total, days, onDaysChange }: { total: number; days: number; onDaysChange: (days: number) => void }) {
  const t = useT();
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 pb-3.5 text-[13px] text-[#0f1111]">
      <span>
        {t('Total-orders')}: {total}
      </span>
      <label className="flex items-center">
        <strong>{t('Sort By')}:</strong>
        <select
          value={days}
          onChange={(event) => onDaysChange(Number(event.target.value))}
          className="ml-1.5 h-[34px] cursor-pointer rounded-md border border-[#d5d9d9] bg-white px-2 focus:border-[#356186] focus:outline-none"
        >
          {DAY_RANGES.map((range) => (
            <option key={range.value} value={range.value}>
              {t(range.label)}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}

/** Angular Material's paginator: items per page, "1 – 10 of 23", previous / next. */
export function Paginator({
  total,
  page,
  pageSize,
  onPage,
  onPageSize,
}: {
  total: number;
  page: number;
  pageSize: number;
  onPage: (page: number) => void;
  onPageSize: (size: number) => void;
}) {
  const t = useT();
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  const arrow =
    'grid size-10 cursor-pointer place-items-center rounded-full text-[#5f6368] hover:bg-black/5 disabled:cursor-default disabled:text-black/25 disabled:hover:bg-transparent';
  return (
    <div className="flex flex-wrap items-center justify-end gap-x-6 gap-y-1 py-1 text-xs text-black/55 max-sm:flex-nowrap max-sm:gap-x-3">
      <label className="flex items-center gap-2">
        <span className="max-sm:sr-only">{t('Items per page')}:</span>
        <select
          value={pageSize}
          onChange={(event) => onPageSize(Number(event.target.value))}
          className="cursor-pointer border-b border-black/40 bg-transparent px-1 py-1 text-xs text-black/85 focus:outline-none"
        >
          {PAGE_SIZES.map((size) => (
            <option key={size} value={size}>
              {size}
            </option>
          ))}
        </select>
      </label>
      <span className="whitespace-nowrap">
        {from} – {to} {t('of')} {total}
      </span>
      <div className="flex">
        <button type="button" aria-label={t('Previous page')} disabled={page <= 1} onClick={() => onPage(page - 1)} className={arrow}>
          <ChevronLeft className="size-5" aria-hidden />
        </button>
        <button type="button" aria-label={t('Next page')} disabled={page >= pages} onClick={() => onPage(page + 1)} className={arrow}>
          <ChevronRight className="size-5" aria-hidden />
        </button>
      </div>
    </div>
  );
}

/** Angular's app-dot-loader. */
export function DotLoader() {
  const t = useT();
  return (
    <div role="status" aria-label={t('Loading...')} className="flex min-h-[320px] items-center justify-center gap-1.5">
      {[0, 1, 2].map((i) => (
        <span key={i} className="size-2.5 animate-bounce rounded-full bg-brand-orange" style={{ animationDelay: `${i * 0.15}s` }} />
      ))}
    </div>
  );
}
