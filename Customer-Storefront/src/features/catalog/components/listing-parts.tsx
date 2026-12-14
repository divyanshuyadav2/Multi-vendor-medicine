'use client';

import Link from 'next/link';
import Image from 'next/image';
import { ChevronLeft } from 'lucide-react';
import { Pagination } from '@/components/ui/pagination';
import { ROUTES } from '@/config/routes';
import { ListingCard, ListingCardGrid } from '@/features/products/components/listing-card';
import type { ProductSummary } from '@/features/products/types';
import { useT } from '@/i18n/i18n-provider';
import { cn } from '@/lib/cn';
import { titleCase } from '@/lib/format';
import type { ActiveCategory, CategoryLink } from '../api';
import { FilterSection } from './listing-filters';
import { LISTING_PARAMS, PAGE_SIZE, resultRange, SORT_OPTIONS } from '../listing';
import { useListingParams } from '../use-listing-params';

/** "All Categories › Parent › Current". */
export function CategoryBreadcrumb({ parents, active }: { parents: CategoryLink[]; active?: CategoryLink }) {
  const t = useT();
  return (
    <nav aria-label={t('Breadcrumb')} className="mb-2.5 text-[13px] text-[#7b7b7b]">
      <ol className="flex flex-wrap items-center gap-1.5">
        <li>{t('All Categories')}</li>
        {parents.map((parent) => (
          <li key={parent.slug} className="flex items-center gap-1.5">
            <span aria-hidden>›</span>
            <Link href={ROUTES.category(parent.slug)} className="hover:underline">
              {titleCase(parent.category_name)}
            </Link>
          </li>
        ))}
        {active && (
          <li className="flex items-center gap-1.5">
            <span aria-hidden>›</span>
            <span aria-current="page">{titleCase(active.category_name)}</span>
          </li>
        )}
      </ol>
    </nav>
  );
}

/** "Categories" filter box: parents (go up), the current category and its children. */
export function CategoryLinks({ parents, active }: { parents: CategoryLink[]; active: ActiveCategory[] }) {
  const t = useT();
  if (!parents.length && !active.length) return null;
  const link = 'mb-[5px] flex items-center gap-1 text-[#212121] hover:text-brand-orange';
  return (
    <FilterSection title={t('Categories')}>
      <ul>
        {parents.map((category) => (
          <li key={category.slug}>
            <Link href={ROUTES.category(category.slug)} className={link}>
              <ChevronLeft className="size-4 shrink-0" aria-hidden />
              {titleCase(category.category_name)}
            </Link>
          </li>
        ))}
        {active.map((category) => (
          <li key={category.slug}>
            <Link href={ROUTES.category(category.slug)} aria-current="page" className={cn(link, 'mb-2')}>
              <ChevronLeft className="size-4 shrink-0" aria-hidden />
              {titleCase(category.category_name)}
            </Link>
            {!!category.child?.length && (
              <ul className="ml-6 mt-[5px]">
                {category.child.map((child) => (
                  <li key={child.slug}>
                    <Link href={ROUTES.category(child.slug)} className={link}>
                      {titleCase(child.category_name)}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>
    </FilterSection>
  );
}

/** "11-20 of 37 results" and the sort select. */
export function ListingToolbar({ total }: { total: number }) {
  const t = useT();
  const { filters, update } = useListingParams();
  const { start, end } = resultRange(filters.page, total);
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 bg-[#f5ece3] p-2.5 text-sm">
      <p className="text-xs" aria-live="polite">
        {t('{start}-{end} of over {total} results').replace('{start}', String(start)).replace('{end}', String(end)).replace('{total}', String(total))}
      </p>
      <label className="flex items-center gap-2">
        <strong>{t('Sort By')}:</strong>
        <select
          value={filters.sort}
          onChange={(event) => update({ [LISTING_PARAMS.sort]: event.target.value })}
          className="w-[133px] cursor-pointer bg-transparent text-sm text-black"
        >
          {SORT_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {t(option.label)}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}

export function ListingGrid({ products }: { products: ProductSummary[] }) {
  return (
    <ListingCardGrid className="pt-6 max-[480px]:pt-0">
      {products.map((product, index) => (
        <li key={product.id}>
          <ListingCard product={product} priority={index < 3} />
        </li>
      ))}
    </ListingCardGrid>
  );
}

/** Titled row under the category results (Angular: _ltd + star-rating cards). */
export function ListingRail({ title, href, products }: { title: string; href: string; products: ProductSummary[] }) {
  const t = useT();
  if (!products.length) return null;
  return (
    <section aria-label={title}>
      <div className="my-[15px] flex items-center justify-between border-b border-[#b4b7b7] pb-2.5">
        <h2 className="text-base leading-7 font-bold text-text">{title}</h2>
        <Link href={href} className="text-sm text-[#0078ff] hover:underline">
          {t('See More')}
          <span className="sr-only">: {title}</span>
        </Link>
      </div>
      <ListingGrid products={products} />
    </section>
  );
}

export function ListingSkeleton({ count = 8 }: { count?: number }) {
  const t = useT();
  return (
    <div role="status" aria-label={t('Loading...')}>
      <ListingCardGrid className="pt-6">
        {Array.from({ length: count }, (_, i) => (
          <li key={i}>
            <div aria-hidden className="h-[407px] animate-pulse rounded-[3px] bg-neutral-100" />
          </li>
        ))}
      </ListingCardGrid>
    </div>
  );
}

export function ListingPagination({ total }: { total: number }) {
  const { filters, hrefWith } = useListingParams();
  return (
    <Pagination
      page={filters.page}
      totalPages={Math.ceil(total / PAGE_SIZE)}
      hrefFor={(page) => hrefWith({ [LISTING_PARAMS.page]: page === 1 ? null : page })}
    />
  );
}

export function NoResults({ onClear }: { onClear?: () => void }) {
  const t = useT();
  // Angular: .no-result-base (empty-search image, 24px grey heading).
  return (
    <div className="pb-[70px] text-center">
      <Image src="/images/empty-search.jpg" alt="" width={268} height={190} className="mx-auto mb-[15px]" />
      <h2 className="text-2xl font-normal tracking-[0.03em] text-[#777]">{t("Sorry! Couldn't find the product you were looking For!!!")}</h2>
      {onClear && (
        <button type="button" onClick={onClear} className="mt-3 cursor-pointer text-link hover:underline">
          {t('Clear filters')}
        </button>
      )}
    </div>
  );
}
