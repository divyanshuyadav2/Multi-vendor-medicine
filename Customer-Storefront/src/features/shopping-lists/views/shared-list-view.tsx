'use client';

import { useCallback, useMemo, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { ROUTES } from '@/config/routes';
import { useT } from '@/i18n/i18n-provider';
import { useHydrated } from '@/lib/use-hydrated';
import { ItemNotesDialog } from '../components/item-notes-dialog';
import { ListItemRow } from '../components/list-item-row';
import { StoreMapDrawer } from '../components/store-map-drawer';
import { useListDetail } from '../hooks';
import type { ListItem } from '../types';
import { ITEM_SORTS, sortItems, type ItemSort } from '../utils';
import { DetailSkeleton } from './list-detail-view';

/**
 * /shared-shopping-list/:id/:name, opened from a shared link (Angular:
 * SharedShoppingListComponent): the list's items with search and sort, the
 * estimated total, and Checkout.
 */
export function SharedListView({ listId, sharedBy }: { listId: number; sharedBy: string }) {
  const t = useT();
  const router = useRouter();
  const hydrated = useHydrated();
  const query = useListDetail(listId);
  const [sort, setSort] = useState<ItemSort>('lastAdded');
  const [filter, setFilter] = useState('');
  const [notesItem, setNotesItem] = useState<ListItem | null>(null);
  const [storeAddress, setStoreAddress] = useState<string | null>(null);
  const closeStoreMap = useCallback(() => setStoreAddress(null), []);

  const items = useMemo(() => query.data?.items ?? [], [query.data]);
  const visible = useMemo(() => {
    const needle = filter.toLowerCase();
    return sortItems(needle ? items.filter((item) => item.product_name.toLowerCase().includes(needle)) : items, sort);
  }, [items, filter, sort]);

  if (!hydrated || query.isPending) return <DetailSkeleton />;

  return (
    <section className="bs-container py-[30px]">
      <div className="mt-4 rounded-[3px] border border-[#e4e4e4] shadow-[0_0_4px_1px_#f5f5f5]">
        <h1 className="px-6 pt-2 text-base font-[550] text-ink">
          {t('List shared by')} {sharedBy}
        </h1>
        <div className="flex flex-wrap items-center justify-between gap-4 p-6">
          <input
            type="text"
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
            placeholder={t('Search The List')}
            aria-label={t('Search The List')}
            className="h-[38px] w-full max-w-[320px] rounded-[5px] border border-[#ced4da] bg-white px-2 py-1.5 text-base text-[#495057] focus:border-brand-focus focus:outline-none"
          />
          <ul className="flex items-center">
            <li className="mr-6 text-center">
              <span className="block text-xs text-body">
                {t('Estimated total for listed items')}
                <br />({t('tax not included')})
              </span>
              <span className="text-lg font-bold text-[#b12704]">₹{query.data?.estimatedTotal ?? 0}</span>
            </li>
            <li>
              {/* Angular's Checkout here opened checkout without adding the list's items to the cart. */}
              <button
                type="button"
                onClick={() => router.push(ROUTES.checkoutAddress())}
                className="mr-5 w-[103px] cursor-pointer rounded-[5px] bg-linear-to-t from-brand-orange-dark to-brand-orange-light px-[15px] py-1.5 text-[15px] font-[550] text-white hover:from-brand-orange hover:to-brand-orange"
              >
                {t('Checkout')}
              </button>
            </li>
          </ul>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 bg-[#f5ece3] p-2.5 text-sm font-[550]">
          <span>
            {t('Total Items')}: {items.length}
          </span>
          <label className="flex items-center gap-1">
            <strong>{t('Sort by')}:</strong>
            <select
              value={sort}
              onChange={(event) => setSort(event.target.value as ItemSort)}
              className="cursor-pointer bg-transparent font-[550] focus:outline-none"
            >
              {ITEM_SORTS.map((option) => (
                <option key={option.value} value={option.value}>
                  {t(option.label)}
                </option>
              ))}
            </select>
          </label>
        </div>

        {!items.length && (
          <div className="p-6 text-center">
            <Image src="/images/shopping-list/shopping-list-empty-page.png" alt="" width={549} height={562} className="mx-auto h-auto max-w-full" />
          </div>
        )}
        {visible.length > 0 && (
          <ul>
            {visible.map((item) => (
              <li key={item.product_id} className="flex border-b border-[#e4e4e4] last:border-b-0">
                <ListItemRow item={item} onEditNotes={() => setNotesItem(item)} onShowStore={setStoreAddress} />
              </li>
            ))}
          </ul>
        )}
      </div>
      <ItemNotesDialog listId={listId} item={notesItem} onClose={() => setNotesItem(null)} />
      <StoreMapDrawer address={storeAddress} onClose={closeStoreMap} />
    </section>
  );
}
