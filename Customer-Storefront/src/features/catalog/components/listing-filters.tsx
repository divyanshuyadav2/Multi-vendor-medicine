'use client';

import { useState, type FormEvent, type ReactNode } from 'react';
import Image from 'next/image';
import { ChevronDown, ChevronLeft, SlidersHorizontal, Star } from 'lucide-react';
import { useT } from '@/i18n/i18n-provider';
import { cn } from '@/lib/cn';
import { titleCase } from '@/lib/format';
import type { StoreOption } from '../api';
import { LISTING_PARAMS, type ListingFilters as Filters } from '../listing';
import { useListingParams } from '../use-listing-params';

const PRICE_PRESETS = [
  { label: '₹50 - ₹250', min: 50, max: 250 },
  { label: '₹250 - ₹500', min: 250, max: 500 },
  { label: '₹500 - ₹1000', min: 500, max: 1000 },
  { label: 'over 1000', min: 1000, max: 10_000_000 },
];
const RATINGS = [4, 3, 2, 1];
const DISCOUNTS = [10, 20, 30, 40, 50];

/**
 * Filter box (Angular: .left-box): grey header with a collapse dash, then the
 * options. Open by default, as in Angular.
 */
export function FilterSection({
  title,
  onClear,
  children,
  defaultOpen = true,
}: {
  title: string;
  onClear?: () => void;
  children: ReactNode;
  defaultOpen?: boolean;
}) {
  const t = useT();
  return (
    <details open={defaultOpen} className="group mt-[15px] rounded-[3px] pb-6 first:mt-0">
      <summary className="flex cursor-pointer list-none items-center justify-between bg-[#f5f3f4] px-[15px] py-2.5 [&::-webkit-details-marker]:hidden">
        <h3 className="text-sm leading-7 font-medium text-text">{title}</h3>
        <Image src="/images/icons/dash.svg" alt="" width={10} height={10} className="size-2.5" />
      </summary>
      <div className="px-[15px] py-2.5 text-sm text-[#4f5860]">
        {onClear && (
          <button type="button" onClick={onClear} className="mb-[7px] flex cursor-pointer items-center hover:text-brand-orange">
            <ChevronLeft className="size-4" aria-hidden />
            <span className="ml-2">{t('Clear')}</span>
          </button>
        )}
        {children}
      </div>
    </details>
  );
}

function Option({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <li className="mb-[5px] max-lg:mb-0">
      <button
        type="button"
        onClick={onClick}
        aria-pressed={active}
        className={cn('flex cursor-pointer items-center text-left hover:text-brand-orange max-lg:min-h-10 max-lg:w-full', active && 'font-bold')}
      >
        {children}
      </button>
    </li>
  );
}

function PriceFilter({ filters }: { filters: Filters }) {
  const t = useT();
  const { update } = useListingParams();
  const [min, setMin] = useState(filters.minPrice?.toString() ?? '');
  const [max, setMax] = useState(filters.maxPrice?.toString() ?? '');
  const setRange = (from: number | null, to: number | null) => update({ [LISTING_PARAMS.minPrice]: from, [LISTING_PARAMS.maxPrice]: to });

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    const from = min ? Number(min) : null;
    const to = max ? Number(max) : null;
    // Accept the range either way round.
    if (from !== null && to !== null && from > to) setRange(to, from);
    else setRange(from, to);
  };

  const active = filters.minPrice !== null || filters.maxPrice !== null;
  return (
    <FilterSection title={t('Price')} onClear={active ? () => setRange(null, null) : undefined}>
      <ul>
        {PRICE_PRESETS.map((preset) => (
          <Option
            key={preset.label}
            active={filters.minPrice === preset.min && filters.maxPrice === preset.max}
            onClick={() => setRange(preset.min, preset.max)}
          >
            {t(preset.label)}
          </Option>
        ))}
      </ul>
      <form onSubmit={onSubmit} className="mt-2.5 flex items-start gap-2.5">
        {[
          { label: t('Min'), value: min, set: setMin },
          { label: t('Max'), value: max, set: setMax },
        ].map((field) => (
          <input
            key={field.label}
            type="number"
            min={0}
            inputMode="numeric"
            aria-label={field.label}
            placeholder={`₹${field.label}`}
            value={field.value}
            onChange={(event) => field.set(event.target.value)}
            className="h-[50px] w-[31%] [appearance:textfield] rounded-[2.5px] border border-[#ced4da] bg-white p-3 text-base text-[#495057] [&::-webkit-inner-spin-button]:appearance-none"
          />
        ))}
        <button
          type="submit"
          className="cursor-pointer rounded-[3px] bg-brand-orange px-2.5 py-[3px] text-sm text-white max-lg:h-[50px] max-lg:px-4 max-lg:font-semibold"
        >
          {t('GO')}
        </button>
      </form>
    </FilterSection>
  );
}

/** Font Awesome-style stars: filled then outlined, orange. */
function FilterStars({ filled }: { filled: number }) {
  return (
    <span className="inline-flex" aria-hidden>
      {Array.from({ length: 5 }, (_, i) => (
        <Star key={i} className={cn('ml-0.5 size-[14px] text-brand-orange', i < filled && 'fill-brand-orange')} strokeWidth={2} />
      ))}
    </span>
  );
}

function RatingFilter({ filters }: { filters: Filters }) {
  const t = useT();
  const { update } = useListingParams();
  return (
    <FilterSection
      title={t('Avg. Customer Rating')}
      onClear={filters.averageRating !== null ? () => update({ [LISTING_PARAMS.averageRating]: null }) : undefined}
    >
      <ul>
        {RATINGS.map((rating) => (
          <Option key={rating} active={filters.averageRating === rating} onClick={() => update({ [LISTING_PARAMS.averageRating]: rating })}>
            <FilterStars filled={rating} />
            <span className="sr-only">
              {rating} {t('stars')}
            </span>
            <span className="ml-[5px]">{t('& Up')}</span>
          </Option>
        ))}
      </ul>
    </FilterSection>
  );
}

function DiscountFilter({ filters }: { filters: Filters }) {
  const t = useT();
  const { update } = useListingParams();
  const setRange = (min: number | null) => update({ [LISTING_PARAMS.minDiscount]: min, [LISTING_PARAMS.maxDiscount]: min === null ? null : 100 });
  return (
    <FilterSection title={t('Discount')} onClear={filters.minDiscount !== null ? () => setRange(null) : undefined}>
      <ul>
        {DISCOUNTS.map((discount) => (
          <Option key={discount} active={filters.minDiscount === discount} onClick={() => setRange(discount)}>
            {t(`${discount}% Off or more`)}
          </Option>
        ))}
      </ul>
    </FilterSection>
  );
}

function StoreFilter({ filters, stores }: { filters: Filters; stores: StoreOption[] }) {
  const t = useT();
  const { update } = useListingParams();
  const setStores = (ids: number[]) => update({ [LISTING_PARAMS.storeIds]: ids.length ? JSON.stringify(ids) : null });
  if (!stores.length) return null;
  return (
    <FilterSection title={t('Shop by Stores')} onClear={filters.storeIds.length ? () => setStores([]) : undefined}>
      <ul>
        {stores.map((store) => {
          const checked = filters.storeIds.includes(store.id);
          return (
            <li key={store.id} className="mb-[7px]">
              <label className="flex cursor-pointer items-center gap-[5px] text-sm text-text">
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => setStores(checked ? filters.storeIds.filter((id) => id !== store.id) : [...filters.storeIds, store.id])}
                  className="size-4 rounded-sm accent-brand-orange"
                />
                {titleCase(store.store_name)}
              </label>
            </li>
          );
        })}
      </ul>
    </FilterSection>
  );
}

/** Filter column for the category and "See More" listings (stacks above results on small screens). */
export function ListingFilters({ stores, before }: { stores: StoreOption[]; before?: ReactNode }) {
  const t = useT();
  const { filters } = useListingParams();
  // Phones and tablets: the filters fold behind a button so the products come first (desktop: always shown).
  const [open, setOpen] = useState(false);
  const active =
    (filters.minPrice !== null || filters.maxPrice !== null ? 1 : 0) +
    (filters.averageRating !== null ? 1 : 0) +
    (filters.minDiscount !== null ? 1 : 0) +
    (filters.storeIds.length ? 1 : 0);
  return (
    <aside aria-label={t('Filters')}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-controls="listing-filters"
        className="mb-3 flex w-full cursor-pointer items-center justify-between rounded-md border border-[#d5d9d9] bg-white px-4 py-3 text-[15px] font-semibold text-ink shadow-sm lg:hidden"
      >
        <span className="flex items-center gap-2">
          <SlidersHorizontal className="size-4 text-brand-orange" aria-hidden />
          {t('Filters')}
          {active > 0 && <span className="grid size-5 place-items-center rounded-full bg-brand-orange text-[11px] font-bold text-white">{active}</span>}
        </span>
        <ChevronDown className={cn('size-4 transition-transform', open && 'rotate-180')} aria-hidden />
      </button>
      <div id="listing-filters" className={cn(!open && 'max-lg:hidden', 'max-lg:mb-4')}>
        {before}
        <PriceFilter key={`${filters.minPrice}-${filters.maxPrice}`} filters={filters} />
        <RatingFilter filters={filters} />
        <DiscountFilter filters={filters} />
        <StoreFilter filters={filters} stores={stores} />
      </div>
    </aside>
  );
}
