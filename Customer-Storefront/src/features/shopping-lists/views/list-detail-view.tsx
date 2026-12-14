'use client';

import { useCallback, useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { LoaderOverlay } from '@/components/ui/loader-overlay';
import { ROUTES } from '@/config/routes';
import { useI18n } from '@/i18n/i18n-provider';
import { cn } from '@/lib/cn';
import { notify } from '@/lib/notify';
import { useHydrated } from '@/lib/use-hydrated';
import { AddItemSearch } from '../components/add-item-search';
import { useDragReorder } from '../components/drag-reorder';
import { ItemNotesDialog } from '../components/item-notes-dialog';
import { ListFormDialog, type ListFormTarget } from '../components/list-form-dialog';
import { ListItemRow } from '../components/list-item-row';
import { ShareSheet } from '../components/share-sheet';
import { StoreMapDrawer } from '../components/store-map-drawer';
import { useCheckoutItems, useListDetail, useRemoveListItem, useReorderItems } from '../hooks';
import { printList } from '../print-list';
import type { ListDetail, ListItem } from '../types';
import { ITEM_SORTS, money, selectionTotals, shareUrl, sortItems, titleCase, type ItemSort } from '../utils';

const EMPTY_LIST: ListDetail = { name: '', isPrimary: 0, items: [], estimatedTotal: 0 };

/** /shopping-list/:id (Angular: WishlistComponent). */
export function ListDetailView({ listId }: { listId: number }) {
  const { t, language } = useI18n();
  const hydrated = useHydrated();
  const query = useListDetail(listId);
  const remove = useRemoveListItem(listId);
  const reorder = useReorderItems(listId);
  const checkoutItems = useCheckoutItems();

  const [sort, setSort] = useState<ItemSort>('lastAdded');
  const [filter, setFilter] = useState('');
  /** Items are selected unless unticked; Angular selected every item again each time the list reloaded. */
  const [unchecked, setUnchecked] = useState<Set<number>>(new Set());
  const [dialog, setDialog] = useState<'rename' | 'create' | 'share' | null>(null);
  const [notesItem, setNotesItem] = useState<ListItem | null>(null);
  const [storeAddress, setStoreAddress] = useState<string | null>(null);
  const closeStoreMap = useCallback(() => setStoreAddress(null), []);

  const [reloading, setReloading] = useState(false);
  /** Angular's getSingleList: reload the list (behind the loader) and select every item again. */
  const reload = async () => {
    setReloading(true);
    await query.refetch();
    setUnchecked(new Set());
    setReloading(false);
  };

  // Angular showed an empty list when the request failed.
  const detail = query.data ?? (query.isError ? EMPTY_LIST : undefined);
  const items = useMemo(() => detail?.items ?? [], [detail]);
  const visible = useMemo(() => {
    const needle = filter.toLowerCase();
    return sortItems(needle ? items.filter((item) => item.product_name.toLowerCase().includes(needle)) : items, sort);
  }, [items, filter, sort]);
  const selected = visible.filter((item) => !unchecked.has(item.product_id));
  const totals = selectionTotals(selected);
  const allChecked = visible.length > 0 && selected.length === visible.length;

  // Angular let any shown rows be dragged and saved the order of the rows on screen.
  const drag = useDragReorder(
    visible.map((item) => item.product_id),
    (order) => {
      setSort('lastAdded');
      reorder.mutate(order, {
        onSuccess: () => void notify.toast(t('Item rearranged successfully')),
        onError: () => void notify.toast(t('Item rearranged failed'), 'error'),
      });
    },
  );
  const byId = new Map(visible.map((item) => [item.product_id, item]));
  const rows = drag.order.flatMap((id) => byId.get(id) ?? []);

  const toggle = (productId: number, checked: boolean) =>
    setUnchecked((prev) => {
      const next = new Set(prev);
      if (checked) next.delete(productId);
      else next.add(productId);
      return next;
    });

  const toggleAll = (checked: boolean) => setUnchecked(checked ? new Set() : new Set(visible.map((item) => item.product_id)));

  const onRemove = (item: ListItem) =>
    remove.mutate(item.id, {
      onSuccess: async () => {
        await reload();
        // Angular showed this two seconds after the list reloaded.
        window.setTimeout(() => void notify.toast(t('Item removed successfully')), 2000);
      },
    });

  const print = () => {
    if (!items.length) return void notify.toast(t('Please add at least 1 item'), 'error');
    printList(
      detail?.name ?? '',
      items,
      {
        shoppingList: t('Shopping List'),
        printed: t('Printed'),
        image: t('Image'),
        product: t('Product'),
        store: t('Store'),
        original: t('Original'),
        price: t('Price'),
        qty: t('Qty'),
        estimatedTotal: `${t('Estimated Total')} (${t('excl. tax')})`,
        priority: t('Priority'),
        need: t('Need'),
        has: t('Has'),
        translate: t,
      },
      language,
    );
  };

  if (!hydrated || !detail) return <DetailSkeleton />;

  const renameTarget: ListFormTarget = { id: listId, name: detail.name, isPrimary: Boolean(detail.isPrimary) };
  const discount = totals.original - totals.total;
  const busy = remove.isPending || reloading || checkoutItems.pending;

  return (
    <section className="bs-container py-[30px]">
      {busy && <LoaderOverlay />}
      <Link href={ROUTES.shoppingList} className="text-sm text-link">
        &lt; {t('Back to List')}
      </Link>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-base font-[550] text-ink">
          {titleCase(detail.name)}
          <button type="button" onClick={() => setDialog('rename')} className="ml-5 cursor-pointer font-normal text-link hover:underline">
            {t('Edit list name')}
          </button>
        </h1>
        <ul className="flex flex-wrap items-center text-sm font-[550]">
          <li className="relative pl-2.5 after:absolute after:top-0 after:-right-[15px] after:h-full after:w-px after:bg-[#ccc]">
            <button type="button" onClick={() => setDialog('create')} className="cursor-pointer text-link hover:underline">
              {t('Create new shopping list')}
            </button>
          </li>
          <li className="relative mx-6 pl-2.5 after:absolute after:top-0 after:-right-[15px] after:h-full after:w-px after:bg-[#ccc]">
            <button type="button" onClick={() => setDialog('share')} className="inline-flex cursor-pointer items-center gap-1 text-link hover:underline">
              <Image src="/images/shopping-list/share.svg" alt="" width={16} height={16} className="size-4" />
              {t('Share list with others')}
            </button>
          </li>
          <li className="pl-2.5">
            <button type="button" onClick={print} className="inline-flex cursor-pointer items-center gap-1 text-link hover:underline">
              <Image src="/images/shopping-list/printer.svg" alt="" width={16} height={16} className="size-4" />
              {t('Print List')}
            </button>
          </li>
        </ul>
      </div>

      <div className="mt-4 rounded-[3px] border border-[#e4e4e4] shadow-[0_0_4px_1px_#f5f5f5]">
        <div className="flex flex-col items-start justify-between gap-5 border-b border-[#e4e4e4] px-5 py-4 md:flex-row md:flex-wrap">
          <div className="flex w-full min-w-[280px] flex-1 flex-col gap-3.5">
            <AddItemSearch listId={listId} productIds={items.map((item) => item.product_id)} onAdded={reload} />
            <div className="flex flex-col gap-[5px]">
              <label htmlFor="list-filter" className="text-xs font-semibold text-[#555]">
                {t('Search within list')}
              </label>
              <input
                id="list-filter"
                type="text"
                value={filter}
                onChange={(event) => setFilter(event.target.value)}
                placeholder={t('Search The List')}
                className="h-[38px] w-full rounded-[5px] border border-[#ced4da] bg-white bg-[url(/images/shopping-list/searchIcon1.png)] bg-size-[30px] bg-[position:right_10px_center] bg-no-repeat py-1.5 pr-10 pl-2 text-base text-[#495057] focus:border-brand-focus focus:outline-none"
              />
            </div>
          </div>

          <aside
            aria-label={t('Order Summary')}
            className="w-full rounded-lg border border-[#f5d9b8] bg-[#fff8f2] px-3.5 py-2.5 md:w-auto md:max-w-[300px] md:min-w-[240px]"
          >
            <h2 className="mb-[7px] border-b border-[#f0dcc8] pb-1.5 text-[13px] font-bold text-header">{t('Order Summary')}</h2>
            <dl className="text-xs">
              <div className="mb-1 flex items-center justify-between">
                <dt className="text-[#555]">{t('Items selected')}</dt>
                <dd className="font-semibold text-[#333]">{totals.count}</dd>
              </div>
              <div className="mb-1 flex items-center justify-between">
                <dt className="text-[#555]">{t('Total MRP')}</dt>
                <dd className="font-semibold text-[#333]">
                  {discount > 0 ? <s className="font-normal text-[#999]">{money(totals.original)}</s> : money(totals.original)}
                </dd>
              </div>
              {discount > 0 && (
                <div className="-mx-[5px] mb-1 flex items-center justify-between rounded bg-[#f0fff4] px-[5px] py-0.5">
                  <dt className="text-[#555]">{t('Discount')}</dt>
                  <dd className="font-semibold text-[#2e7d32]">- {money(discount)}</dd>
                </div>
              )}
              <div className="my-[5px] border-t border-dashed border-[#e0c9b0]" />
              <div className="mb-2 flex items-center justify-between">
                <dt className="text-[#555]">
                  {t('Estimated Total')} <span className="text-[10px] text-[#888]">({t('excl. tax')})</span>
                </dt>
                <dd className="text-[15px] font-semibold text-[#b12704]">{money(totals.total)}</dd>
              </div>
            </dl>
            <button
              type="button"
              onClick={() => checkoutItems.run(selected)}
              className="w-full cursor-pointer rounded bg-linear-to-t from-brand-orange-dark to-brand-orange-light p-1.5 text-[13px] font-semibold text-white hover:from-brand-orange hover:to-brand-orange"
            >
              {t('Checkout')} ({totals.count})
            </button>
          </aside>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 bg-[#f5ece3] p-2.5 text-sm font-[550]">
          <div className="flex items-center gap-3">
            <label className="flex cursor-pointer items-center gap-1.5">
              <input
                type="checkbox"
                checked={allChecked}
                onChange={(event) => toggleAll(event.target.checked)}
                className="size-4 cursor-pointer accent-brand-orange"
              />
              {t('Select All')}
            </label>
            <span>
              {t('Total Items')}: {items.length}
            </span>
          </div>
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
        {rows.length > 0 && (
          <ul data-reorder-list>
            {rows.map((item) => (
              <li
                key={item.product_id}
                data-reorder-id={item.product_id}
                className={cn(
                  'group/row relative flex items-center border-b border-[#e4e4e4] bg-white last:border-b-0',
                  drag.draggingId === item.product_id && 'z-10 bg-[#f7f7f7] shadow-lg',
                )}
              >
                <label className="flex w-9 shrink-0 cursor-pointer items-center justify-center self-stretch max-sm:w-8">
                  <input
                    type="checkbox"
                    checked={!unchecked.has(item.product_id)}
                    onChange={(event) => toggle(item.product_id, event.target.checked)}
                    aria-label={`${t('Select')} ${item.product_name}`}
                    className="size-[18px] cursor-pointer accent-brand-orange"
                  />
                </label>
                <div className="w-[45px] shrink-0 max-sm:w-7">
                  {rows.length > 1 && (
                    <button
                      type="button"
                      {...drag.handleProps(item.product_id)}
                      aria-label={`${t('Move')} ${item.product_name} (${t('drag, or use the up and down arrow keys')})`}
                      className="flex w-[35px] cursor-move touch-none flex-col items-center text-[11px] text-[#dedede] uppercase opacity-0 max-sm:w-7 group-hover/row:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100"
                    >
                      {t('Up')}
                      <span className="relative my-5 block w-full px-0 py-[5px]">
                        <span className="absolute -top-2.5 left-2 border-x-[10px] border-b-[10px] border-x-transparent border-b-[#dedede]" />
                        {[0, 1, 2, 3, 4, 5].map((i) => (
                          <i key={i} className="mb-[5px] block h-0.5 w-full bg-[#dedede] last:mb-0" />
                        ))}
                        <span className="absolute -bottom-2.5 left-2 rotate-180 border-x-[10px] border-b-[10px] border-x-transparent border-b-[#dedede]" />
                      </span>
                      {t('Down')}
                    </button>
                  )}
                </div>
                <ListItemRow item={item} onEditNotes={() => setNotesItem(item)} onRemove={() => onRemove(item)} onShowStore={setStoreAddress} />
              </li>
            ))}
          </ul>
        )}
      </div>

      <ListFormDialog open={dialog === 'rename'} onClose={() => setDialog(null)} list={renameTarget} onSaved={reload} />
      <ListFormDialog open={dialog === 'create'} onClose={() => setDialog(null)} />
      <ShareSheet open={dialog === 'share'} onClose={() => setDialog(null)} title={detail.name} url={shareUrl(listId, detail.name)} onPrint={print} />
      <ItemNotesDialog listId={listId} item={notesItem} onClose={() => setNotesItem(null)} />
      <StoreMapDrawer address={storeAddress} onClose={closeStoreMap} />
    </section>
  );
}

export function DetailSkeleton() {
  return (
    <section aria-busy className="bs-container min-h-screen py-[30px] pt-[72px]">
      <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
        <div className="space-y-4">
          {[0, 1].map((i) => (
            <div key={i} className="space-y-3 rounded border border-line-soft p-4">
              <div className="h-[60px] animate-pulse rounded bg-neutral-100" />
              <div className="flex gap-3">
                <div className="h-[95px] w-[50px] animate-pulse rounded bg-neutral-100" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-[100px] animate-pulse rounded bg-neutral-100" />
                  <div className="h-4 w-[170px] animate-pulse rounded bg-neutral-100" />
                  <div className="h-4 w-[220px] animate-pulse rounded bg-neutral-100" />
                </div>
              </div>
            </div>
          ))}
        </div>
        <div className="space-y-4">
          <div className="h-40 animate-pulse rounded border border-line-soft bg-neutral-50" />
          <div className="h-24 animate-pulse rounded border border-line-soft bg-neutral-50" />
        </div>
      </div>
    </section>
  );
}
