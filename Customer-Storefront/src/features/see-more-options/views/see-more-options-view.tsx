'use client';

import { useMemo, useState, type ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { ChevronDown, ImageOff, RotateCw, SlidersHorizontal } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Pagination } from '@/components/ui/pagination';
import { ROUTES } from '@/config/routes';
import { useSession } from '@/features/auth/session-provider';
import { formatPrice, storageImageUrl } from '@/features/products/utils';
import { useI18n } from '@/i18n/i18n-provider';
import { ApiError, errorMessage } from '@/lib/api/types';
import { cn } from '@/lib/cn';
import { titleCase } from '@/lib/format';
import { OPTIONS_PAGE_SIZE, seeMoreOptionsApi, type SimilarProduct } from '../api';

const SORTS = [
  { value: '', label: 'Best Match' },
  { value: 'ASC', label: 'Price (low to high)' },
  { value: 'DESC', label: 'Price (high to low)' },
  { value: 'RATING', label: 'Rating' },
] as const;

const effectivePrice = (product: SimilarProduct) => Number.parseFloat(product.discount_price || product.price) || 0;

function discountPercent(product: SimilarProduct) {
  const list = Number.parseFloat(product.price) || 0;
  const sale = Number.parseFloat(product.discount_price ?? '') || 0;
  return sale > 0 && sale < list ? Math.round(((list - sale) / list) * 100) : 0;
}

function listParam(params: URLSearchParams, key: string) {
  return (params.get(key) ?? '').split(',').filter(Boolean);
}

/** CSS colour for a swatch, or null when the name isn't a colour the browser knows. */
function swatch(name: string) {
  return typeof CSS !== 'undefined' && CSS.supports('color', name) ? name : null;
}

/** Filter box (Angular: .left-box with .lft-bg header and an orange "Clear"). */
function FilterBox({ title, onClear, children }: { title: string; onClear?: () => void; children: ReactNode }) {
  const { t } = useI18n();
  return (
    <section className="mb-[15px] rounded-[3px] border border-[#e9e9e9]">
      <div className="flex items-center justify-between bg-[#f5f3f4] px-[15px] py-2.5">
        <h3 className="text-xs font-semibold tracking-[0.5px]">{title}</h3>
        {onClear && (
          <button type="button" onClick={onClear} className="cursor-pointer text-xs text-brand-orange">
            {t('Clear')}
          </button>
        )}
      </div>
      <div className="px-[15px] py-2.5">{children}</div>
    </section>
  );
}

function CheckList({ options, selected, onToggle, colors }: { options: string[]; selected: string[]; onToggle: (value: string) => void; colors?: boolean }) {
  return (
    <ul>
      {options.map((option) => (
        <li key={option} className="mb-1.5 last:mb-0">
          <label className="flex cursor-pointer items-center gap-1.5 text-[13px] text-[#4f5860] hover:text-brand-orange">
            <input type="checkbox" checked={selected.includes(option)} onChange={() => onToggle(option)} />
            {colors && swatch(option) && <span className="size-3 rounded-full border border-black/20" style={{ background: swatch(option)! }} aria-hidden />}
            {titleCase(option)}
          </label>
        </li>
      ))}
    </ul>
  );
}

/** Angular: .smo-card. */
function OptionCard({ product }: { product: SimilarProduct }) {
  const { t } = useI18n();
  const [failed, setFailed] = useState(false);
  const image = failed ? null : storageImageUrl(product.featured_image_name, product.featured_dir_name);
  const percent = discountPercent(product);
  const rating = Number(product.avg_rating) || 0;
  const inStock = !product.stock || product.stock === 'In stock';
  const tags = [...(product.matched_colors ?? []), ...(product.matched_styles ?? [])];

  return (
    <Link
      href={ROUTES.product(product.slug)}
      className="flex flex-col overflow-hidden rounded-md border border-[#eaeaec] bg-white text-[#282c3f] transition duration-150 hover:-translate-y-0.5 hover:shadow-[0_2px_16px_4px_rgb(40_44_63/8%)]"
    >
      <div className="relative flex h-[200px] items-center justify-center bg-[#f9f9f9] p-3">
        <span className="relative size-full">
          {/* Angular falls back to assets/images/no-image.jpeg. */}
          <Image
            src={image ?? '/images/no-image.jpeg'}
            alt={product.product_name}
            fill
            sizes="240px"
            className="object-contain"
            onError={() => setFailed(true)}
          />
        </span>
        {percent > 0 && (
          <span className="absolute top-2.5 left-2.5 rounded-[3px] bg-[#ff3f6c] px-2 py-0.5 text-[11px] font-bold text-white">
            {percent}% {t('OFF')}
          </span>
        )}
      </div>
      <div className="flex flex-col gap-1 p-3">
        {product.brand && <p className="text-xs tracking-[0.5px] text-[#7e818c] uppercase">{product.brand}</p>}
        <h3 className="truncate text-sm font-semibold">{titleCase(product.product_name)}</h3>
        <p className="text-[13px]">
          <span aria-hidden>
            {Array.from({ length: 5 }, (_, i) => (
              <span key={i} className={i < Math.round(rating) ? 'text-[#f5a623]' : 'text-[#d4d5d9]'}>
                ★
              </span>
            ))}
          </span>
          <span className="sr-only">{rating} / 5</span>
          <span className="ml-1 text-xs text-[#7e818c]">({product.total_review ?? 0})</span>
        </p>
        <p>
          <span className="mr-2 text-[15px] font-bold">{formatPrice(product.discount_price || product.price)}</span>
          {percent > 0 && <span className="text-[13px] text-[#7e818c] line-through">{formatPrice(product.price)}</span>}
        </p>
        {product.store_name && (
          <p className="text-xs text-[#4f5860]">
            {t('Sold By')}: <strong>{titleCase(product.store_name)}</strong>
          </p>
        )}
        {tags.length > 0 && (
          <ul className="flex flex-wrap gap-1" aria-label={t('Matches')}>
            {tags.map((tag) => (
              <li key={tag} className="rounded-[10px] bg-[#f5f3f4] px-2 py-px text-[11px]">
                {titleCase(tag)}
              </li>
            ))}
          </ul>
        )}
        {product.stock && <p className={cn('text-xs font-semibold', inStock ? 'text-[#03a685]' : 'text-[#ff5722]')}>{t(product.stock)}</p>}
      </div>
    </Link>
  );
}

/** /see-more-options/:id — products similar to one product (Angular: SeeMoreOptionsComponent). */
export function SeeMoreOptionsView({ id }: { id: string }) {
  const { t, language } = useI18n();
  const { session } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const colors = listParam(params, 'color');
  const styles = listParam(params, 'style');
  const page = Math.max(1, Number.parseInt(params.get('page') ?? '1', 10) || 1);
  const [sort, setSort] = useState<(typeof SORTS)[number]['value']>('');
  // Brand, store and price only narrow the loaded page, as in Angular (the API has no such filters).
  const [brands, setBrands] = useState<string[]>([]);
  const [stores, setStores] = useState<string[]>([]);
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');

  const request = { id, colors, styles, page, userId: session?.userId };
  const { data, isPending, isError, error, refetch, isFetching } = useQuery({
    queryKey: ['see-more-options', language, request],
    queryFn: () => seeMoreOptionsApi.list(request),
    placeholderData: keepPreviousData,
  });

  const loaded = useMemo(() => data?.products ?? [], [data]);
  const brandOptions = useMemo(() => [...new Set(loaded.map((p) => p.brand).filter((b): b is string => !!b))], [loaded]);
  const storeOptions = useMemo(() => [...new Set(loaded.map((p) => p.store_name).filter((s): s is string => !!s))], [loaded]);
  const localFilters = brands.length > 0 || stores.length > 0 || minPrice !== '' || maxPrice !== '';

  const products = useMemo(() => {
    const min = minPrice === '' ? -Infinity : Number(minPrice);
    const max = maxPrice === '' ? Infinity : Number(maxPrice);
    const list = loaded.filter(
      (p) =>
        (!brands.length || (p.brand && brands.includes(p.brand))) &&
        (!stores.length || (p.store_name && stores.includes(p.store_name))) &&
        effectivePrice(p) >= min &&
        effectivePrice(p) <= max,
    );
    if (sort === 'ASC') list.sort((a, b) => effectivePrice(a) - effectivePrice(b));
    if (sort === 'DESC') list.sort((a, b) => effectivePrice(b) - effectivePrice(a));
    if (sort === 'RATING') list.sort((a, b) => (b.avg_rating ?? 0) - (a.avg_rating ?? 0));
    return list;
  }, [loaded, brands, stores, minPrice, maxPrice, sort]);

  const setList = (key: 'color' | 'style', values: string[]) => {
    const next = new URLSearchParams(params);
    if (values.length) next.set(key, values.join(','));
    else next.delete(key);
    next.delete('page');
    router.push(`${pathname}${next.size ? `?${next}` : ''}`, { scroll: false });
  };
  const toggleIn = (list: string[], value: string) => (list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);
  const filtered = colors.length > 0 || styles.length > 0 || localFilters;
  // Phones and tablets: the filters fold behind a button so the results come first.
  const [filtersOpen, setFiltersOpen] = useState(false);
  const clearPrice = () => {
    setMinPrice('');
    setMaxPrice('');
  };
  const clearAll = () => {
    setBrands([]);
    setStores([]);
    clearPrice();
    if (colors.length || styles.length) router.push(pathname, { scroll: false });
  };

  if (isError && error instanceof ApiError) {
    return (
      <div className="bs-container-fluid pt-6 pb-10 text-center">
        <Image src="/images/not-found.png" alt="" width={200} height={54} className="mx-auto" />
        <p className="mt-4 text-base font-semibold">{t('Product not found')}</p>
      </div>
    );
  }

  const source = data?.source;
  // With brand/store/price narrowing, count what is shown (Angular kept the server total).
  const total = localFilters ? products.length : (data?.total ?? 0);
  const start = total ? (localFilters ? 1 : (page - 1) * OPTIONS_PAGE_SIZE + 1) : 0;
  const end = localFilters ? products.length : Math.min(total, page * OPTIONS_PAGE_SIZE);
  const sourceImage = source && storageImageUrl(source.featured_image_name ?? source.gallery?.[0]?.image_name, source.featured_dir_name);

  return (
    <div className="bs-container-fluid min-h-[60vh] pt-6 pb-10">
      {source ? (
        <Link href={ROUTES.product(source.slug)} className="flex items-center gap-4">
          <span className="relative grid size-[72px] shrink-0 place-items-center overflow-hidden rounded-md border border-[#eaeaec] bg-white">
            {sourceImage ? (
              <Image src={sourceImage} alt="" fill sizes="72px" className="object-contain" />
            ) : (
              <ImageOff className="size-6 text-neutral-300" aria-hidden />
            )}
          </span>
          <h1>
            <span className="block text-[13px] text-[#7e818c]">{t('More options like')}</span>
            <span className="text-xl font-semibold text-[#282c3f]">{titleCase(source.product_name)}</span>
          </h1>
        </Link>
      ) : (
        <div className="h-[72px] animate-pulse rounded bg-neutral-100" aria-hidden />
      )}

      <div className="-mx-[15px] mt-6 flex flex-wrap">
        <aside aria-label={t('Filters')} className="w-full px-[15px] lg:w-1/6">
          <button
            type="button"
            onClick={() => setFiltersOpen(!filtersOpen)}
            aria-expanded={filtersOpen}
            aria-controls="options-filters"
            className="mb-3 flex w-full cursor-pointer items-center justify-between rounded-md border border-[#d5d9d9] bg-white px-4 py-3 text-[15px] font-semibold text-ink shadow-sm lg:hidden"
          >
            <span className="flex items-center gap-2">
              <SlidersHorizontal className="size-4 text-brand-orange" aria-hidden />
              {t('Filters')}
              {filtered && <span className="size-2 rounded-full bg-brand-orange" aria-label={t('Filters applied')} />}
            </span>
            <ChevronDown className={cn('size-4 transition-transform', filtersOpen && 'rotate-180')} aria-hidden />
          </button>
          <div id="options-filters" className={cn(!filtersOpen && 'max-lg:hidden', 'max-lg:mb-4')}>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-bold max-lg:sr-only">{t('Filters')}</h2>
              {filtered && (
                <button type="button" onClick={clearAll} className="cursor-pointer text-[13px] text-brand-orange max-lg:py-2">
                  {t('Clear All')}
                </button>
              )}
            </div>
            {!!data?.colors.length && (
              <FilterBox title={t('Color')} onClear={colors.length ? () => setList('color', []) : undefined}>
                <CheckList colors options={data.colors} selected={colors} onToggle={(v) => setList('color', toggleIn(colors, v))} />
              </FilterBox>
            )}
            {!!data?.styles.length && (
              <FilterBox title={t('Style')} onClear={styles.length ? () => setList('style', []) : undefined}>
                <CheckList options={data.styles} selected={styles} onToggle={(v) => setList('style', toggleIn(styles, v))} />
              </FilterBox>
            )}
            {brandOptions.length > 0 && (
              <FilterBox title={t('Brand')} onClear={brands.length ? () => setBrands([]) : undefined}>
                <CheckList options={brandOptions} selected={brands} onToggle={(v) => setBrands(toggleIn(brands, v))} />
              </FilterBox>
            )}
            {storeOptions.length > 0 && (
              <FilterBox title={t('Shop by Stores')} onClear={stores.length ? () => setStores([]) : undefined}>
                <CheckList options={storeOptions} selected={stores} onToggle={(v) => setStores(toggleIn(stores, v))} />
              </FilterBox>
            )}
            {loaded.length > 0 && (
              <FilterBox title={t('Price')} onClear={minPrice || maxPrice ? clearPrice : undefined}>
                <div className="flex items-center">
                  <input
                    type="number"
                    min={0}
                    aria-label={t('Min')}
                    placeholder={t('Min')}
                    value={minPrice}
                    onChange={(event) => setMinPrice(event.target.value)}
                    className="w-full min-w-0 rounded-[3px] border border-[#d4d5d9] px-1.5 py-1 text-[13px]"
                  />
                  <span className="mx-1" aria-hidden>
                    -
                  </span>
                  <input
                    type="number"
                    min={0}
                    aria-label={t('Max')}
                    placeholder={t('Max')}
                    value={maxPrice}
                    onChange={(event) => setMaxPrice(event.target.value)}
                    className="w-full min-w-0 rounded-[3px] border border-[#d4d5d9] px-1.5 py-1 text-[13px]"
                  />
                </div>
              </FilterBox>
            )}
          </div>
        </aside>

        <div className="w-full min-w-0 px-[15px] lg:w-5/6">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-[#f5ece3] p-2.5">
            <p className="text-[13px] text-[#7e818c]" aria-live="polite">
              {t('{start}-{end} of {total} results').replace('{start}', String(start)).replace('{end}', String(end)).replace('{total}', String(total))}
            </p>
            <label className="text-[13px]">
              <strong>{t('Sort By')}:</strong>
              <select
                value={sort}
                onChange={(event) => setSort(event.target.value as typeof sort)}
                className="ml-1.5 rounded-[3px] border border-[#d4d5d9] bg-white px-2 py-1"
              >
                {SORTS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {t(option.label)}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {isPending ? (
            <ul className="grid grid-cols-[repeat(auto-fill,minmax(210px,1fr))] gap-5 pt-5" role="status" aria-label={t('Loading...')}>
              {Array.from({ length: 4 }, (_, i) => (
                <li key={i} className="h-[340px] animate-pulse rounded-md bg-neutral-100" />
              ))}
            </ul>
          ) : isError ? (
            <div className="mt-10 text-center">
              <p className="text-body">{errorMessage(error)}</p>
              <Button variant="navy" className="mt-4" loading={isFetching} onClick={() => void refetch()}>
                <RotateCw className="size-4" aria-hidden />
                {t('Try again')}
              </Button>
            </div>
          ) : products.length ? (
            <div aria-busy={isFetching}>
              <ul className="grid grid-cols-[repeat(auto-fill,minmax(210px,1fr))] gap-5 pt-5">
                {products.map((product) => (
                  <li key={product.id}>
                    <OptionCard product={product} />
                  </li>
                ))}
              </ul>
              {!localFilters && (
                <Pagination
                  className="mt-3"
                  page={page}
                  totalPages={Math.ceil(data.total / OPTIONS_PAGE_SIZE)}
                  hrefFor={(target) => {
                    const next = new URLSearchParams(params);
                    if (target === 1) next.delete('page');
                    else next.set('page', String(target));
                    return `${pathname}${next.size ? `?${next}` : ''}`;
                  }}
                />
              )}
            </div>
          ) : (
            <div className="py-10 text-center">
              <Image src="/images/not-found.png" alt="" width={200} height={54} className="mx-auto" />
              <p className="mt-4 text-base font-semibold">{t('No other options found')}</p>
              {filtered && (
                <button type="button" onClick={clearAll} className="mt-3 cursor-pointer text-brand-orange">
                  {t('Clear filters')}
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
