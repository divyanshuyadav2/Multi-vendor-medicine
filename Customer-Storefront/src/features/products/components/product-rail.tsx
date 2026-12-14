'use client';

import Link from 'next/link';
import { ROUTES } from '@/config/routes';
import { ProductCard } from './product-card';
import { ProductCardSkeleton, ProductGrid } from './product-grid';
import type { ProductSummary } from '../types';
import { useT } from '@/i18n/i18n-provider';
import { cn } from '@/lib/cn';

function RailHeader({ title, seeMoreHref }: { title: string; seeMoreHref?: string }) {
  const t = useT();
  return (
    <div className="mb-5 flex items-center justify-between gap-3 border-b border-[#b4b7b7] pb-2.5 max-[480px]:mb-3.5 max-[480px]:pb-2">
      <h2 className="text-[23px] leading-7 font-bold tracking-[0.5px] text-text max-[480px]:text-[19px] max-[480px]:leading-6 max-[480px]:tracking-normal">
        {title}
      </h2>
      {seeMoreHref && (
        <Link
          href={seeMoreHref}
          className="shrink-0 text-[15px] tracking-[0.5px] whitespace-nowrap text-[#0078ff] hover:underline max-[480px]:-my-2 max-[480px]:py-2 max-[480px]:text-sm max-[480px]:font-medium"
        >
          {t('See More')}
          <span className="sr-only">: {title}</span>
        </Link>
      )}
    </div>
  );
}

/**
 * On phones the rail becomes a swipeable row (about two cards in view) instead
 * of one full-width card per row; wider screens keep the grid.
 */
const RAIL_SCROLL =
  'max-[480px]:-mx-[15px] max-[480px]:flex-nowrap max-[480px]:snap-x max-[480px]:snap-mandatory max-[480px]:overflow-x-auto max-[480px]:scroll-px-[15px] max-[480px]:px-[15px] max-[480px]:pb-1 max-[480px]:[scrollbar-width:none] max-[480px]:[&::-webkit-scrollbar]:hidden ' +
  'max-[480px]:[&>li]:mx-0 max-[480px]:[&>li]:mr-3 max-[480px]:[&>li]:mb-2 max-[480px]:[&>li]:w-[44%] max-[480px]:[&>li]:shrink-0 max-[480px]:[&>li]:snap-start';

/** Titled product grid with a "See More" link (Angular: ProductListComponent). */
export function ProductRail({
  title,
  seeMoreKey,
  categorySlug,
  products,
  bestSeller,
  priority,
  className,
}: {
  title: string;
  /** "See More" listing key; omit to hide the link. */
  seeMoreKey?: string;
  /** Limits "See More" to this category; defaults to all departments. */
  categorySlug?: string;
  products: ProductSummary[];
  bestSeller?: boolean;
  priority?: boolean;
  className?: string;
}) {
  if (!products.length) return null;

  return (
    <section aria-label={title} className={cn('mt-[30px] bs-container max-[480px]:mt-6', className)}>
      <RailHeader title={title} seeMoreHref={seeMoreKey ? ROUTES.browse(seeMoreKey, categorySlug) : undefined} />
      <ProductGrid className={RAIL_SCROLL}>
        {products.map((product, index) => (
          <li key={product.id}>
            <ProductCard product={product} bestSeller={bestSeller} priority={priority && index < 4} />
          </li>
        ))}
      </ProductGrid>
    </section>
  );
}

export function ProductRailSkeleton() {
  return (
    <div className="mt-[30px] bs-container" aria-hidden>
      <div className="mb-5 h-8 w-48 animate-pulse rounded bg-neutral-200" />
      <ProductGrid className={RAIL_SCROLL}>
        {Array.from({ length: 4 }, (_, i) => (
          <li key={i}>
            <ProductCardSkeleton />
          </li>
        ))}
      </ProductGrid>
    </div>
  );
}
