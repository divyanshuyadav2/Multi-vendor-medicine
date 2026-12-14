'use client';

import { RotateCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { BrowseCard } from '@/features/products/components/browse-card';
import { useT } from '@/i18n/i18n-provider';
import { errorMessage } from '@/lib/api/types';
import { titleCase } from '@/lib/format';
import { ListingFilters } from '../components/listing-filters';
import { CategoryBreadcrumb, CategoryLinks, ListingPagination, ListingSkeleton, ListingToolbar, NoResults } from '../components/listing-parts';
import { useBrowseProducts } from '../hooks';
import { CLEAR_FILTERS, hasActiveFilters } from '../listing';
import { useListingParams } from '../use-listing-params';

/** Heading for each "See More" key sent by the home page and category rails. */
const RAIL_TITLES: Record<string, string> = {
  new_releases: 'New Release',
  most_viewed: 'Most Viewed',
  recommended: 'Recommended For You',
  recommended_for_you: 'Recommended For You',
  top_sellers: 'Best Sellers',
  top_seller_products: 'Best Sellers',
  best_price_products: 'Best Price',
  top_rated: 'Top Rated',
};

export const ALL_DEPARTMENTS = 'any-department';

/** Full, paged list behind a rail's "See More" link (Angular: BrowseComponent). */
export function BrowseView({ slug, railKey }: { slug: string; railKey: string }) {
  const t = useT();
  const { filters, update } = useListingParams();
  const { data, isPending, isError, error, refetch, isFetching } = useBrowseProducts(slug, railKey, filters);
  const active = slug === ALL_DEPARTMENTS ? undefined : data?.activeCategory[0];
  const railTitle = RAIL_TITLES[railKey] ? t(RAIL_TITLES[railKey]) : titleCase(railKey.replace(/_/g, ' '));

  return (
    // Same layout as the category page (Angular BrowseComponent reuses it).
    <div className="bs-container-fluid py-10">
      <CategoryBreadcrumb parents={data?.parents ?? []} active={active} />
      <h1 className="mb-4 text-[15px] leading-6 font-normal text-text">
        {railTitle}
        {active && <span> · {titleCase(active.category_name)}</span>}
      </h1>

      <div className="-mx-[15px] flex flex-wrap">
        <div className="w-full px-[15px] lg:w-1/6">
          <ListingFilters stores={data?.stores ?? []} before={active && <CategoryLinks parents={data?.parents ?? []} active={data?.activeCategory ?? []} />} />
        </div>

        <div className="w-full min-w-0 px-[15px] pt-[15px] max-[480px]:px-0 lg:w-5/6">
          {isPending ? (
            <ListingSkeleton />
          ) : isError ? (
            <div className="mt-10 text-center">
              <p className="text-body">{errorMessage(error)}</p>
              <Button variant="navy" className="mt-4" loading={isFetching} onClick={() => void refetch()}>
                <RotateCw className="size-4" aria-hidden />
                {t('Try again')}
              </Button>
            </div>
          ) : data.products.length ? (
            <div aria-busy={isFetching}>
              <ListingToolbar total={data.total} />
              <ul className="grid grid-cols-1 md:grid-cols-5 md:gap-x-[2%]">
                {data.products.map((product, index) => (
                  <li key={product.id}>
                    <BrowseCard product={product} priority={index < 5} />
                  </li>
                ))}
              </ul>
              <ListingPagination total={data.total} />
            </div>
          ) : (
            <NoResults onClear={hasActiveFilters(filters) ? () => update(CLEAR_FILTERS) : undefined} />
          )}
        </div>
      </div>
    </div>
  );
}
