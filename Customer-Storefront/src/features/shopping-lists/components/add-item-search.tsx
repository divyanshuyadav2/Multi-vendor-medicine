'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { useQuery } from '@tanstack/react-query';
import { storageImageUrl } from '@/features/products/utils';
import { useT } from '@/i18n/i18n-provider';
import { cn } from '@/lib/cn';
import { notify } from '@/lib/notify';
import { ApiError } from '@/lib/api/types';
import { shrinkImage } from '@/lib/image-resize';
import { useDebounced } from '@/lib/use-debounced';
import { shoppingListApi } from '../api';
import type { SearchProduct } from '../types';
import { money, searchProductId, searchProductPrice } from '../utils';
import { ItemImage } from './item-image';

/** Before shrinking: phone photos are often 5-12 MB; what is uploaded is ~150 KB. */
const MAX_IMAGE_BYTES = 20 * 1024 * 1024;

type ImageSearch = { preview: string; status: 'loading' | 'done'; results: SearchProduct[] };

/**
 * "Add item to list": search products by name or by a photo, pick one, then
 * "Add to List" (Angular: WishlistComponent's product search).
 */
export function AddItemSearch({ listId, productIds, onAdded }: { listId: number; productIds: number[]; onAdded: () => Promise<unknown> }) {
  const t = useT();
  const box = useRef<HTMLDivElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const imageRun = useRef(0);
  const [keyword, setKeyword] = useState('');
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<SearchProduct | null>(null);
  const [image, setImage] = useState<ImageSearch | null>(null);
  const [adding, setAdding] = useState(false);

  // Angular searched 400 ms after typing stopped; picking a product fills the box without searching again.
  const term = useDebounced(keyword.trim());
  const textSearch = useQuery({
    queryKey: ['product-search-list', term],
    queryFn: () => shoppingListApi.searchProducts(term),
    enabled: Boolean(term) && !image && term !== selected?.product_name,
    staleTime: 60_000,
  });

  const results = image ? (image.status === 'done' ? image.results : null) : term && keyword.trim() ? (textSearch.data ?? null) : null;
  const searching = image ? image.status === 'loading' : Boolean(term) && textSearch.isFetching;
  const inList = (product: SearchProduct) => productIds.includes(searchProductId(product));
  const showDropdown = open && (searching || results !== null);

  // Clicking outside closes the suggestions (Angular onDocumentClick).
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!box.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open]);

  const clearImage = () => {
    imageRun.current += 1;
    setImage(null);
  };

  const onType = (value: string) => {
    clearImage();
    setKeyword(value);
    setSelected(null);
    setOpen(Boolean(value.trim()));
  };

  const onPick = (product: SearchProduct) => {
    if (inList(product)) return;
    setSelected(product);
    setKeyword(product.product_name);
    setOpen(false);
  };

  const onImage = (file: File | undefined) => {
    if (fileInput.current) fileInput.current.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) return void notify.toast(t('Please choose an image file'), 'error');
    if (file.size > MAX_IMAGE_BYTES) return void notify.toast(t('Image must be smaller than 20 MB'), 'error');
    const run = ++imageRun.current;
    setKeyword('');
    setSelected(null);
    setOpen(true);
    setImage({ preview: '', status: 'loading', results: [] });
    const reader = new FileReader();
    reader.onload = () => run === imageRun.current && setImage((prev) => prev && { ...prev, preview: String(reader.result) });
    reader.readAsDataURL(file);
    shrinkImage(file)
      .then(shoppingListApi.searchByImage)
      .then(
        (found) => run === imageRun.current && setImage((prev) => prev && { ...prev, status: 'done', results: found }),
        (error: unknown) => {
          if (run !== imageRun.current) return;
          setImage((prev) => prev && { ...prev, status: 'done', results: [] });
          // 404/405/501: the backend has no photo search yet.
          const unavailable = error instanceof ApiError && [404, 405, 501].includes(error.httpStatus ?? 0);
          void notify.toast(t(unavailable ? 'Search by image is not available yet.' : "Couldn't search by image. Please try again."), 'error');
        },
      );
  };

  const onAdd = async () => {
    if (!selected || adding) return;
    setAdding(true);
    try {
      await shoppingListApi.addProduct(searchProductId(selected), listId);
    } catch {
      setAdding(false);
      return void notify.toast(t("Sorry, we couldn't add this item to your list. Please try again."), 'error');
    }
    clearImage();
    setSelected(null);
    setKeyword('');
    setOpen(false);
    await onAdded();
    setAdding(false);
    void notify.toast(t('Item added successfully'));
  };

  return (
    <div className="flex flex-col gap-[5px]">
      <label htmlFor="add-item-search" className="text-xs font-semibold text-[#555]">
        {t('Add item to list')}
      </label>
      <div className="flex flex-wrap items-center gap-2.5">
        <div
          ref={box}
          // A photo can also be dropped on, or pasted into, the search box.
          onDragOver={(event) => {
            if (event.dataTransfer.types.includes('Files')) event.preventDefault();
          }}
          onDrop={(event) => {
            const file = event.dataTransfer.files[0];
            if (!file) return;
            event.preventDefault();
            onImage(file);
          }}
          className="relative min-w-[200px] flex-1"
        >
          <input
            id="add-item-search"
            type="text"
            role="combobox"
            aria-expanded={showDropdown}
            aria-controls="add-item-results"
            autoComplete="off"
            value={keyword}
            onChange={(event) => onType(event.target.value)}
            onFocus={() => setOpen(results !== null || image !== null)}
            onKeyDown={(event) => event.key === 'Escape' && setOpen(false)}
            onPaste={(event) => {
              const file = Array.from(event.clipboardData.files).find((item) => item.type.startsWith('image/'));
              if (!file) return;
              event.preventDefault();
              onImage(file);
            }}
            placeholder={t('Search product to add...')}
            className="h-[38px] w-full rounded-[5px] border border-[#ced4da] bg-white py-1.5 pr-[72px] pl-2 text-base text-[#495057] focus:border-brand-focus focus:outline-none"
          />
          {searching && (
            <span
              aria-label={t('Searching...')}
              className="absolute top-1/2 right-[46px] -mt-2 size-4 animate-spin rounded-full border-2 border-[#ddd] border-t-[#be0000]"
            />
          )}
          <button
            type="button"
            onClick={() => fileInput.current?.click()}
            title={t('Search by image (or drop / paste a photo)')}
            aria-label={t('Search by image')}
            className="absolute top-1/2 right-1.5 grid size-8 -translate-y-1/2 cursor-pointer place-items-center rounded p-1 hover:bg-[#f1f1f1]"
          >
            <Image src="/images/icons/cameraIcon.png" alt="" width={24} height={24} className="size-6 object-contain" />
          </button>
          <input ref={fileInput} type="file" accept="image/*" hidden onChange={(event) => onImage(event.target.files?.[0])} />

          {showDropdown && (
            <div
              id="add-item-results"
              className="absolute top-[calc(100%+4px)] right-0 left-0 z-50 max-h-[320px] overflow-y-auto rounded-md border border-[#e4e4e4] bg-white shadow-[0_8px_24px_rgba(0,0,0,0.12)]"
            >
              {image?.preview && (
                <div className="flex items-center gap-2.5 border-b border-[#eee] bg-[#fafafa] px-3.5 py-2 text-xs font-semibold text-[#555]">
                  {/* eslint-disable-next-line @next/next/no-img-element -- a local data: URL preview */}
                  <img src={image.preview} alt="" className="size-9 rounded border border-[#ddd] object-cover" />
                  <span className="flex-1">{t('Results for your image')}</span>
                  <button
                    type="button"
                    onClick={() => {
                      clearImage();
                      setSelected(null);
                      setOpen(false);
                    }}
                    aria-label={t('Clear')}
                    className="cursor-pointer text-[13px] text-[#888] hover:text-[#be0000]"
                  >
                    &#10005;
                  </button>
                </div>
              )}
              {searching && !results?.length && <p className="px-4 py-3.5 text-center text-[13px] text-[#888]">{t('Searching...')}</p>}
              {!searching && results && !results.length && <p className="px-4 py-3.5 text-center text-[13px] text-[#888]">{t('No products found')}</p>}
              {Boolean(results?.length) && (
                <ul role="listbox" aria-label={t('Add item to list')} className="py-1">
                  {results!.map((product) => (
                    <SearchRow
                      key={searchProductId(product)}
                      product={product}
                      added={inList(product)}
                      selected={selected === product}
                      onPick={() => onPick(product)}
                    />
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={onAdd}
          disabled={!selected || adding}
          className="cursor-pointer rounded border border-[#bebebe] bg-[#f1f1f1] px-4 py-[7px] text-[13px] font-semibold whitespace-nowrap text-text hover:enabled:bg-[#e4e4e4] disabled:cursor-not-allowed disabled:opacity-55"
        >
          {adding ? t('Adding...') : t('Add to List')}
        </button>
      </div>
    </div>
  );
}

function SearchRow({ product, added, selected, onPick }: { product: SearchProduct; added: boolean; selected: boolean; onPick: () => void }) {
  const t = useT();
  const { final, base, discountLabel } = searchProductPrice(product);
  const rating = Number(product.avg_rating) || 0;
  return (
    <li
      role="option"
      aria-selected={selected}
      aria-disabled={added}
      tabIndex={added ? -1 : 0}
      title={added ? t('Already added to this list') : undefined}
      onClick={onPick}
      onKeyDown={(event) => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        onPick();
      }}
      className={cn(
        'flex items-center gap-3 border-l-[3px] border-transparent px-3.5 py-2 transition-colors focus-visible:outline-none',
        added ? 'cursor-not-allowed bg-[#fafafa]' : 'cursor-pointer hover:bg-[#f7f7f7] focus-visible:bg-[#f7f7f7]',
        selected && 'border-l-[#be0000] bg-[#fff5f5]',
      )}
    >
      <div className={cn('flex min-w-0 flex-1 items-center gap-3', added && 'opacity-50')}>
        <ItemImage src={storageImageUrl(product.featured_image_name, product.featured_dir_name ?? 'store_documents')} alt="" className="size-[42px] p-0" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-medium text-[#222]" title={product.product_name}>
            {product.product_name}
          </p>
          <p className="mt-[3px] flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11.5px] text-[#777]">
            {product.store_name && <span className="max-w-[160px] truncate">&#127978; {product.store_name}</span>}
            <span className="inline-flex items-center gap-[3px]">
              <span className="tracking-[1px]" aria-label={`${rating} / 5`}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <span key={star} className={rating >= star ? 'text-[#f5a623]' : 'text-[#d6d6d6]'}>
                    &#9733;
                  </span>
                ))}
              </span>
              <span className="text-[#999]">({Number(product.total_reviews) || 0})</span>
            </span>
          </p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-0.5 text-right">
          <span className="text-sm font-bold text-[#be0000]">{money(final)}</span>
          {discountLabel && (
            <>
              <span className="text-[11.5px] text-[#999] line-through">{money(base)}</span>
              <span className="rounded-[3px] bg-[#e8f5e9] px-1.5 py-px text-[10px] font-bold whitespace-nowrap text-[#2e7d32]">
                {discountLabel} {t('OFF')}
              </span>
            </>
          )}
        </div>
      </div>
      {added && (
        <span className="shrink-0 rounded-[10px] border border-[#c8e6c9] bg-[#e8f5e9] px-2 py-0.5 text-[10.5px] font-semibold whitespace-nowrap text-[#2e7d32]">
          &#10003; {t('Already added')}
        </span>
      )}
      {selected && <span className="shrink-0 text-base font-bold text-[#be0000]">&#10003;</span>}
    </li>
  );
}
