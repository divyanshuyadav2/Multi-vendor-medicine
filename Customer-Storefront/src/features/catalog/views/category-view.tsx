'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { ImageOff, RotateCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/config/routes';
import { useT } from '@/i18n/i18n-provider';
import { errorMessage } from '@/lib/api/types';
import { storageImageUrl } from '@/features/products/utils';
import { titleCase } from '@/lib/format';
import type { CategoryTile } from '../api';
import { ListingFilters } from '../components/listing-filters';
import {
  CategoryBreadcrumb,
  CategoryLinks,
  ListingGrid,
  ListingPagination,
  ListingRail,
  ListingSkeleton,
  ListingToolbar,
  NoResults,
} from '../components/listing-parts';
import { useCategoryProducts } from '../hooks';
import { CLEAR_FILTERS, hasActiveFilters } from '../listing';
import { useListingParams } from '../use-listing-params';

/** Rails under the results, with their "See More" keys (Angular: CategoryComponent). */
const CATEGORY_RAILS = [
  { key: 'recommended_for_you', title: 'Recommended For You' },
  { key: 'top_seller_products', title: 'Best Sellers' },
  { key: 'best_price_products', title: 'Best Price' },
  { key: 'top_rated', title: 'Top Rated' },
] as const;

/** The tile's picture: a file in `dir_name` (older data: a JSON array of paths, which storageImageUrl also reads). */
const tileImage = (tile: CategoryTile) => storageImageUrl(tile.image_name, tile.dir_name);

function SubCategoryTile({ tile }: { tile: CategoryTile }) {
  const [failed, setFailed] = useState(false);
  const image = failed ? null : tileImage(tile);
  return (
    <Link href={ROUTES.category(tile.slug)} className="flex w-44 shrink-0 snap-start flex-col items-center rounded border border-[#e2e2e2] p-3 hover:shadow-md">
      <div className="relative grid size-32 place-items-center">
        {image ? (
          <Image src={image} alt="" fill sizes="128px" className="object-contain" onError={() => setFailed(true)} />
        ) : (
          <ImageOff className="size-10 text-neutral-300" aria-hidden />
        )}
      </div>
      <span className="mt-3 text-center font-semibold text-ink">{titleCase(tile.category_name)}</span>
    </Link>
  );
}

export function CategoryView({ slug }: { slug: string }) {
  const t = useT();
  const { filters, update } = useListingParams();
  const { data, isPending, isError, error, refetch, isFetching } = useCategoryProducts(slug, filters);
  const active = data?.activeCategory[0];
  const filtered = hasActiveFilters(filters);

  // Angular: container-fluid, 2/10 Bootstrap columns, filters stacked above results below 992px.
  return (
    <div className="bs-container-fluid py-10">
      <CategoryBreadcrumb parents={data?.parents ?? []} active={active} />
      <h1 className="mb-4 text-[15px] leading-6 font-normal text-text">{active ? titleCase(active.category_name) : titleCase(slug.replace(/-/g, ' '))}</h1>

      <div className="-mx-[15px] flex flex-wrap">
        <div className="w-full px-[15px] lg:w-1/6">
          <ListingFilters stores={data?.stores ?? []} before={<CategoryLinks parents={data?.parents ?? []} active={data?.activeCategory ?? []} />} />
        </div>

        <div className="w-full min-w-0 px-[15px] max-[480px]:px-0 lg:w-5/6">
          {data?.subCategories.length ? (
            <section aria-labelledby="shop-by-category" className="mt-6 mb-[15px]">
              <div className="my-[15px] border-b border-[#b4b7b7] pb-2.5">
                <h2 id="shop-by-category" className="text-base leading-7 font-bold text-text">
                  {t('Shop By Category')}
                </h2>
              </div>
              <ul className="flex snap-x gap-5 overflow-x-auto pb-2">
                {data.subCategories.map((tile) => (
                  <li key={tile.slug}>
                    <SubCategoryTile tile={tile} />
                  </li>
                ))}
              </ul>
            </section>
          ) : (
            <div className="h-[15px]" />
          )}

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
              <ListingGrid products={data.products} />
              <ListingPagination total={data.total} />
            </div>
          ) : (
            <NoResults onClear={filtered ? () => update(CLEAR_FILTERS) : undefined} />
          )}

          {data &&
            CATEGORY_RAILS.map((rail) => (
              <ListingRail key={rail.key} title={t(rail.title)} href={ROUTES.browse(rail.key, slug)} products={data.rails[rail.key]} />
            ))}
        </div>
      </div>
    </div>
  );
}
