'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Search } from 'lucide-react';
import { ROUTES } from '@/config/routes';
import { useT } from '@/i18n/i18n-provider';
import { useDebounced } from '@/lib/use-debounced';
import { useHydrated } from '@/lib/use-hydrated';
import { DeleteListDialog } from '../components/delete-list-dialog';
import { ListFormDialog } from '../components/list-form-dialog';
import { useShoppingLists } from '../hooks';
import type { ShoppingList } from '../types';
import { LIST_SORTS, sortListsBy, titleCase, type ListSort } from '../utils';

/** /shopping-list (Angular: ShoppingListComponent). */
export function ShoppingListsView() {
  const t = useT();
  const hydrated = useHydrated();
  const [sort, setSort] = useState<ListSort>('lastAdded');
  const [search, setSearch] = useState('');
  // Angular searched on the server, 400 ms after typing stopped.
  const query = useShoppingLists({ search: useDebounced(search.trim()) });
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<{ id: number; name: string } | null>(null);
  const lists = sortListsBy(query.data ?? [], sort);
  // Angular hid the lists and showed the skeleton while each search loaded.
  const loading = !hydrated || query.isPending || query.isPlaceholderData;

  return (
    <section className="bs-container py-[30px]">
      <div className="relative h-[220px] overflow-hidden rounded-md">
        <Image src="/images/shopping-list/shopping-list.jpg" alt="" fill priority sizes="(max-width: 1200px) 100vw, 1140px" className="object-cover" />
        <div className="absolute inset-0 flex flex-col items-start justify-center gap-4 bg-linear-to-r from-[#041e42]/75 to-[#041e42]/30 px-[30px]">
          <h1 className="text-[22px] font-bold text-white">{t('My Shopping Lists')}</h1>
          <button
            type="button"
            onClick={() => setCreating(true)}
            className="cursor-pointer rounded bg-linear-to-t from-brand-orange-dark to-brand-orange-light px-5 py-2 text-sm font-semibold text-white hover:from-brand-orange hover:to-brand-orange"
          >
            + {t('Create New List')}
          </button>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded bg-[#f5ece3] px-3.5 py-2.5">
        <label className="flex items-center gap-2 text-sm">
          <strong className="whitespace-nowrap">{t('Sort by')}:</strong>
          <select
            value={sort}
            onChange={(event) => setSort(event.target.value as ListSort)}
            className="cursor-pointer border-0 bg-transparent py-1 text-sm focus:outline-none"
          >
            {LIST_SORTS.map((option) => (
              <option key={option.value} value={option.value}>
                {t(option.label)}
              </option>
            ))}
          </select>
        </label>
        <div className="relative w-full min-w-[200px] flex-1 sm:max-w-[320px]">
          <input
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t('Search list name')}
            aria-label={t('Search list name')}
            className="h-9 w-full rounded border border-[#ced4da] bg-white py-1.5 pr-9 pl-2.5 text-sm focus:border-brand-focus focus:outline-none"
          />
          <Search className="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-[#888]" aria-hidden />
        </div>
      </div>

      {loading ? (
        <ListsSkeleton />
      ) : (
        <>
          <ul className="mt-6 grid gap-x-[2%] gap-y-4 md:grid-cols-3">
            {lists.map((list) => (
              <ListCard key={list.id} list={list} onDelete={() => setDeleting({ id: list.id, name: list.name })} />
            ))}
          </ul>
          {!lists.length && (
            <div className="py-10 text-center text-sm text-[#888]">
              <Image src="/images/shopping-list/shopping-list-empty-page.png" alt="" width={220} height={225} className="mx-auto mb-3" />
              <p>{t('No shopping lists found')}</p>
            </div>
          )}
        </>
      )}

      <ListFormDialog open={creating} onClose={() => setCreating(false)} />
      <DeleteListDialog list={deleting} onClose={() => setDeleting(null)} />
    </section>
  );
}

function ListCard({ list, onDelete }: { list: ShoppingList; onDelete: () => void }) {
  const t = useT();
  return (
    <li className="group relative flex min-h-[110px] flex-col justify-between rounded-md border border-[#e2e2e2] px-4 pt-3.5 pb-2.5 shadow-[0_2px_4px_rgba(0,0,0,0.08)] transition-[box-shadow,border-color] hover:border-brand-orange-light hover:shadow-[0_4px_12px_rgba(240,121,6,0.18)]">
      <div className="mb-1 min-h-[18px]">
        {Boolean(list.is_primary) && (
          <span className="rounded-[10px] bg-linear-to-t from-brand-orange-dark to-brand-orange-light px-2 py-0.5 text-[10px] font-semibold tracking-[0.3px] text-white">
            {t('Primary')}
          </span>
        )}
      </div>
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          {/* The whole card opens the list (the link covers it); Delete sits above the link. */}
          <h2 className="mb-1 truncate text-[15px] font-semibold text-header">
            <Link href={ROUTES.shoppingListDetail(list.id)} className="text-inherit after:absolute after:inset-0 hover:text-inherit hover:no-underline">
              {titleCase(list.name)}
            </Link>
          </h2>
          <span className="flex items-center gap-[5px] text-xs text-[#7f7f7f]">
            <i className="inline-block size-1.5 rounded-full bg-brand-orange" aria-hidden />
            {list.item ?? 0} {t('item')}
          </span>
        </div>
        <Image src="/images/shopping-list/right-arrow.png" alt="" width={9} height={13} className="w-2.5 shrink-0 opacity-50 group-hover:opacity-100" />
      </div>
      <div className="mt-2 border-t border-[#f0f0f0] pt-1.5">
        <button type="button" onClick={onDelete} className="relative z-10 cursor-pointer text-xs font-medium text-[#346186] hover:text-[#be0000]">
          {t('Delete List')}
        </button>
      </div>
    </li>
  );
}

function ListsSkeleton() {
  return (
    <div aria-busy className="mt-5 flex gap-[2%]">
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex-1 space-y-2.5 rounded-md border border-[#e2e2e2] p-3.5 shadow-[0_2px_4px_rgba(0,0,0,0.08)]">
          <div className="h-4 w-[90%] animate-pulse rounded bg-neutral-100" />
          <div className="h-4 w-[70%] animate-pulse rounded bg-neutral-100" />
          <div className="h-4 w-1/2 animate-pulse rounded bg-neutral-100" />
        </div>
      ))}
    </div>
  );
}
