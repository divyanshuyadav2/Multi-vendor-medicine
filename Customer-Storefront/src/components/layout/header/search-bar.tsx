'use client';

import { useRef, useState, type FormEvent } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Image from 'next/image';
import { ROUTES } from '@/config/routes';
import { useSearchCategories } from '@/features/catalog/hooks';
import { useT } from '@/i18n/i18n-provider';
import { cn } from '@/lib/cn';
import { titleCase } from '@/lib/format';

const ALL = '';

/** Category select + query box (Angular: HeaderSearchInputComponent). */
export function SearchBar({ className }: { className?: string }) {
  const t = useT();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: categories = [] } = useSearchCategories();
  const inputRef = useRef<HTMLInputElement>(null);
  const [category, setCategory] = useState(searchParams.get('category') ?? ALL);
  const [query, setQuery] = useState(searchParams.get('query') ?? '');

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) {
      inputRef.current?.focus();
      return;
    }
    router.push(ROUTES.search(trimmed, category || undefined));
  };

  const focusRing = 'focus:relative focus:z-10 focus:outline-none focus:ring-2 focus:ring-[#f90]';

  return (
    <form role="search" onSubmit={onSubmit} className={cn('flex h-10 w-full', className)}>
      <select
        aria-label={t('Select category')}
        value={category}
        onChange={(event) => {
          setCategory(event.target.value);
          inputRef.current?.focus();
        }}
        className={cn(
          'w-[130px] shrink-0 cursor-pointer truncate rounded-l border border-r-0 border-[#aaa] bg-[rgba(227,219,219,0.91)] pt-[3px] pr-[3px] pb-[5px] pl-0.5 text-[13px] text-black max-[480px]:hidden',
          focusRing,
        )}
      >
        <option value={ALL}>{titleCase(t('All Categories'))}</option>
        {categories.map((item) => (
          <option key={item.category_id} value={String(item.category_id)}>
            {titleCase(item.category_name)}
          </option>
        ))}
      </select>
      <input
        ref={inputRef}
        type="search"
        name="query"
        aria-label={t('Search')}
        placeholder={t('Search by Products, Category, Store, Use & Application')}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        className={cn(
          // The camera is decorative, as in Angular (a background image with no action).
          'min-w-0 flex-1 rounded-l-none border border-[#ccc] bg-white bg-[url(/images/icons/cameraIcon.png)] bg-[length:30px] bg-[position:right_10px_center] bg-no-repeat py-px pr-12 pl-1 text-sm text-black max-[480px]:rounded-l max-[480px]:pl-2.5',
          focusRing,
        )}
      />
      <button type="submit" aria-label={t('Search')} className={cn('grid w-11 shrink-0 cursor-pointer place-items-center rounded-r bg-[#f58314]', focusRing)}>
        <Image src="/images/icons/loupe.svg" alt="" width={18} height={18} className="size-[18px]" />
      </button>
    </form>
  );
}
