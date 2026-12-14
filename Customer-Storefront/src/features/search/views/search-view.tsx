'use client';

import { useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { ChevronDown, RotateCw, Search, SearchX } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Pagination } from '@/components/ui/pagination';
import { Stars } from '@/components/ui/stars';
import { useHeaderCategories } from '@/features/catalog/hooks';
import { ListingCard } from '@/features/products/components/listing-card';
import { useI18n } from '@/i18n/i18n-provider';
import { errorMessage } from '@/lib/api/types';
import { cn } from '@/lib/cn';
import { titleCase } from '@/lib/format';
import { FACETS, hitToProduct, isSearchConfigured, searchProducts, type Facet, type SearchRequest } from '../algolia';

/** URL parameter for each facet; repeated for multiple values (`?brand=A&brand=B`). */
const FACET_PARAMS: Record<Facet, string> = { category_name: 'cat', brand: 'brand', store_name: 'store' };
const FACET_TITLES: Record<Facet, string> = { category_name: 'Category', brand: 'Brands', store_name: 'Store Name' };
const RATINGS = [4, 3, 2, 1];
const FILTER_PARAMS = [...Object.values(FACET_PARAMS), 'min_price', 'max_price', 'rating', 'page'];

function numberParam(params: URLSearchParams, key: string) {
  const value = Number.parseFloat(params.get(key) ?? '');
  return Number.isFinite(value) ? value : undefined;
}

function FacetList({
  facet,
  options,
  selected,
  onToggle,
}: {
  facet: Facet;
  options: { value: string; count: number }[];
  selected: string[];
  onToggle: (value: string) => void;
}) {
  const { t } = useI18n();
  const [filter, setFilter] = useState('');
  const [expanded, setExpanded] = useState(false);

  const visible = options.filter((option) => option.value.toLowerCase().includes(filter.toLowerCase()));
  const shown = expanded ? visible : visible.slice(0, 10);
  return (
    <Panel title={t(FACET_TITLES[facet])}>
      <label className="relative mb-4 block">
        <span className="sr-only">{`${t('Search')} ${t(FACET_TITLES[facet])}`}</span>
        <Search className="absolute top-1/2 left-5 size-2.5 -translate-y-1/2 text-brand-orange" strokeWidth={3} aria-hidden />
        <input
          type="search"
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          placeholder={`${t('Search for')} ${t(FACET_TITLES[facet])}...`}
          className="h-10 w-full rounded-[3px] bg-[rgba(65,66,71,0.06)] px-11 text-sm text-[rgba(33,36,61,0.8)] placeholder:text-[rgba(33,36,61,0.5)] focus:outline-none"
        />
      </label>
      <ul className="space-y-[25px]">
        {shown.map((option) => (
          <li key={option.value}>
            <label className="flex cursor-pointer items-center text-sm text-text">
              <input
                type="checkbox"
                checked={selected.includes(option.value)}
                onChange={() => onToggle(option.value)}
                className="mr-4 size-4 cursor-pointer appearance-none rounded-sm bg-[rgba(65,66,71,0.08)] checked:bg-brand-orange"
              />
              <span className="min-w-0 truncate">{titleCase(option.value)}</span>
              <span className="ml-2 rounded px-1 text-[12.4px] leading-5 font-semibold text-[rgba(33,36,61,0.8)] bg-[rgba(65,66,71,0.08)]">{option.count}</span>
            </label>
          </li>
        ))}
      </ul>
      {visible.length > 10 && (
        <button type="button" onClick={() => setExpanded((value) => !value)} className="mt-4 cursor-pointer text-sm text-brand-orange">
          {expanded ? t('See less') : t('See more')}
        </button>
      )}
    </Panel>
  );
}

/** Angular InstantSearch panel: divider, uppercase heading. */
function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-t border-[#ebecf3] py-8">
      <h3 className="pb-4 text-sm leading-[22.4px] font-medium tracking-[0.08rem] text-[#21243d] uppercase">{title}</h3>
      {children}
    </section>
  );
}

function PriceRange({ min, max, onApply }: { min?: number; max?: number; onApply: (min?: number, max?: number) => void }) {
  const { t } = useI18n();
  const [from, setFrom] = useState(min?.toString() ?? '');
  const [to, setTo] = useState(max?.toString() ?? '');
  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    const a = from ? Number(from) : undefined;
    const b = to ? Number(to) : undefined;
    if (a !== undefined && b !== undefined && a > b) onApply(b, a);
    else onApply(a, b);
  };
  return (
    <form onSubmit={onSubmit} className="mt-2 flex items-center gap-1.5">
      {[
        { label: t('Min'), value: from, set: setFrom },
        { label: t('Max'), value: to, set: setTo },
      ].map((field) => (
        <input
          key={field.label}
          type="number"
          min={0}
          aria-label={field.label}
          placeholder={field.label}
          value={field.value}
          onChange={(event) => field.set(event.target.value)}
          className="h-8 min-w-0 flex-1 rounded-sm border border-[#ccc] px-2 text-sm"
        />
      ))}
      <button type="submit" className="h-8 cursor-pointer rounded-sm border border-[#ccc] bg-neutral-100 px-2.5 text-sm font-semibold">
        {t('Go')}
      </button>
    </form>
  );
}

/** Product search backed by Algolia (Angular: SearchComponent with InstantSearch). */
export function SearchView() {
  const { t, language } = useI18n();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  // Every top-level category, so `?category=<id>` links work even for ones the header select hides.
  const { data: departments = [], isPending: departmentsPending } = useHeaderCategories();

  const query = params.get('query') ?? '';
  const departmentId = params.get('category');
  const department = departments.find((item) => String(item.id) === departmentId)?.category_name;
  const refinements = useMemo(
    () => Object.fromEntries(FACETS.map((facet) => [facet, params.getAll(FACET_PARAMS[facet])])) as Record<Facet, string[]>,
    [params],
  );
  const minPrice = numberParam(params, 'min_price');
  const maxPrice = numberParam(params, 'max_price');
  const minRating = numberParam(params, 'rating');
  const page = Math.max(1, Math.floor(numberParam(params, 'page') ?? 1));

  const request: SearchRequest = { query, language, page, department, refinements, minPrice, maxPrice, minRating };
  const configured = isSearchConfigured();
  // Wait for the department name before searching a department.
  const ready = configured && (!departmentId || !departmentsPending);
  const { data, isPending, isError, error, refetch, isFetching } = useQuery({
    queryKey: ['search', request],
    queryFn: ({ signal }) => searchProducts(request, signal),
    enabled: ready,
    placeholderData: keepPreviousData,
  });

  /** Applies a filter change; filters always go back to page 1. */
  const navigate = (mutate: (next: URLSearchParams) => void) => {
    const next = new URLSearchParams(params);
    mutate(next);
    next.delete('page');
    router.push(`${pathname}?${next}`, { scroll: false });
  };
  const toggle = (facet: Facet, value: string) =>
    navigate((next) => {
      const key = FACET_PARAMS[facet];
      const values = next.getAll(key);
      next.delete(key);
      for (const item of values.includes(value) ? values.filter((v) => v !== value) : [...values, value]) next.append(key, item);
    });
  const setNumber = (key: string, value?: number) => navigate((next) => (value === undefined ? next.delete(key) : next.set(key, String(value))));
  const clearAll = () => navigate((next) => FILTER_PARAMS.forEach((key) => next.delete(key)));
  const hasFilters = FILTER_PARAMS.some((key) => key !== 'page' && params.has(key));

  const filters = (
    <>
      {FACETS.map((facet) => (
        <FacetList key={facet} facet={facet} options={data?.facets[facet] ?? []} selected={refinements[facet]} onToggle={(value) => toggle(facet, value)} />
      ))}
      <Panel title={t('Price')}>
        {data?.priceStats && (
          <p className="text-xs text-[rgba(33,36,61,0.7)]">
            ₹{Math.floor(data.priceStats.min)} – ₹{Math.ceil(data.priceStats.max)}
          </p>
        )}
        <PriceRange
          key={`${minPrice}-${maxPrice}`}
          min={minPrice}
          max={maxPrice}
          onApply={(min, max) =>
            navigate((next) => {
              if (min === undefined) next.delete('min_price');
              else next.set('min_price', String(min));
              if (max === undefined) next.delete('max_price');
              else next.set('max_price', String(max));
            })
          }
        />
      </Panel>
      <Panel title={t('Rating')}>
        <ul className="space-y-2 text-sm">
          {RATINGS.map((rating) => (
            <li key={rating}>
              <button
                type="button"
                aria-pressed={minRating === rating}
                onClick={() => setNumber('rating', minRating === rating ? undefined : rating)}
                className={cn('flex cursor-pointer items-center gap-1.5', minRating === rating && 'font-bold')}
              >
                <Stars value={rating} className="text-base" label={`${rating} ${t('stars')}`} />
                {t('& Up')}
              </button>
            </li>
          ))}
        </ul>
      </Panel>
    </>
  );

  let results;
  if (!configured) {
    results = <p className="mt-10 text-center text-body">{t('Search is not configured.')}</p>;
  } else if (isPending) {
    results = (
      <ul className="grid grid-cols-2 lg:grid-cols-4" role="status" aria-label={t('Loading...')}>
        {Array.from({ length: 8 }, (_, i) => (
          <li key={i} className="p-2">
            <div aria-hidden className="h-[391px] animate-pulse rounded-[3px] bg-neutral-100" />
          </li>
        ))}
      </ul>
    );
  } else if (isError) {
    results = (
      <div className="mt-10 text-center">
        <p className="text-body">{errorMessage(error)}</p>
        <Button variant="navy" className="mt-4" loading={isFetching} onClick={() => void refetch()}>
          <RotateCw className="size-4" aria-hidden />
          {t('Try again')}
        </Button>
      </div>
    );
  } else if (!data.hits.length) {
    // Angular: InstantSearch "no results" panel.
    results = (
      <div className="mt-10 flex flex-col items-center text-center">
        <SearchX className="size-14 text-neutral-300" aria-hidden />
        <h2 className="mt-3 text-lg font-medium text-[#21243d]">{t("Sorry, we can't find any matches to your query!")}</h2>
        {hasFilters && (
          <>
            <p className="mt-1 text-[rgba(33,36,61,0.7)]">{t('Try to reset your applied filters.')}</p>
            <Button variant="secondary" className="mt-4" onClick={clearAll}>
              {t('Clear filters')}
            </Button>
          </>
        )}
      </div>
    );
  } else {
    results = (
      <div aria-busy={isFetching}>
        <ul className="grid grid-cols-2 lg:grid-cols-4">
          {data.hits.map((hit, index) => (
            <li key={hit.objectID}>
              <ListingCard product={hitToProduct(hit)} priority={index < 4} />
            </li>
          ))}
        </ul>
        <Pagination
          className="mt-3.5"
          page={page}
          totalPages={data.totalPages}
          hrefFor={(target) => {
            const next = new URLSearchParams(params);
            if (target === 1) next.delete('page');
            else next.set('page', String(target));
            return `${pathname}?${next}`;
          }}
        />
      </div>
    );
  }

  const heading = query ? `${t('Results for')} "${query}"` : t('All products');
  return (
    // Angular: InstantSearch layout, 260px filter column + results, 16px page padding.
    <div className="px-4 pt-8 pb-10">
      <h1 className="sr-only">
        {heading}
        {department && ` · ${titleCase(department)}`}
      </h1>
      <p className="sr-only" aria-live="polite">
        {data ? t('{total} results').replace('{total}', String(data.total)) : ''}
      </p>

      <div className="lg:flex">
        <div className="lg:mr-5 lg:w-[260px] lg:shrink-0">
          <div className="flex items-center justify-between border-b border-[#ebecf3] pt-4 pb-8">
            <h2 className="text-xl leading-8 font-medium text-text">{t('Filters')}</h2>
            <button
              type="button"
              onClick={clearAll}
              disabled={!hasFilters}
              className="flex cursor-pointer items-center gap-1.5 text-sm text-[rgba(33,36,61,0.7)] disabled:cursor-default disabled:opacity-60"
            >
              <RotateCw className="size-2.5" aria-hidden />
              {t('Clear filters')}
            </button>
          </div>
          <details className="group lg:hidden">
            <summary className="flex cursor-pointer list-none items-center justify-between py-3 font-medium [&::-webkit-details-marker]:hidden">
              {t('Show filters')}
              <ChevronDown className="size-4 transition-transform group-open:rotate-180" aria-hidden />
            </summary>
            {filters}
          </details>
          <aside aria-label={t('Filters')} className="hidden lg:block">
            {filters}
          </aside>
        </div>
        <div className="min-w-0 flex-1">
          <div className="hidden h-20 border-b border-[#ebecf3] lg:block" />
          <div className="pt-[30px]">{results}</div>
        </div>
      </div>
    </div>
  );
}
