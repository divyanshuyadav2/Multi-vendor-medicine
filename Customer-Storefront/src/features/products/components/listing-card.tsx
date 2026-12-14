'use client';

import { useState, type ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ImageOff } from 'lucide-react';
import { ROUTES } from '@/config/routes';
import { useSession } from '@/features/auth/session-provider';
import { SaveToListDialog } from '@/features/shopping-lists/components/save-to-list-dialog';
import { useT } from '@/i18n/i18n-provider';
import { cn } from '@/lib/cn';
import { titleCase } from '@/lib/format';
import { notify } from '@/lib/notify';
import type { ProductSummary } from '../types';
import { parseListIds, productPricing, storageImageUrl } from '../utils';

/** Angular's CSS stars (★★★★★, gold up to the rating). */
function RatingStars({ value }: { value: number }) {
  const percent = `${(Math.max(0, Math.min(5, value)) / 5) * 100}%`;
  return (
    <span
      role="img"
      aria-label={`${value} / 5`}
      className="inline-block bg-clip-text font-[Times,serif] text-xl leading-none tracking-[3px] text-transparent"
      style={{ backgroundImage: `linear-gradient(90deg, #ffa41c ${percent}, rgb(206 204 204) ${percent})` }}
    >
      ★★★★★
    </span>
  );
}

/**
 * Product tile for category, "See More" and search results
 * (Angular: StarRatingProductCardComponent): borderless 280px tile with stars
 * and "Sold By". On phones the grid shows two per row with hairline dividers.
 */
export function ListingCard({ product, priority, details }: { product: ProductSummary; priority?: boolean; details?: ReactNode }) {
  const t = useT();
  const router = useRouter();
  const pathname = usePathname();
  const { session } = useSession();
  const [listIds, setListIds] = useState(() => parseListIds(product.added_shopping_list_ids));
  const [dialogOpen, setDialogOpen] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);
  const image = imageFailed ? null : storageImageUrl(product.featured_image_name, product.featured_dir_name);
  const { current, original } = productPricing(product);
  const name = titleCase(product.product_name);
  const saved = listIds.length > 0;
  const storeName = product.store_name || product.sold_by;

  const onHeart = () => {
    if (!session) {
      void notify.toast(t('Please sign in to access Shopping Lists'), 'info');
      router.push(`${ROUTES.login}?returnUrl=${encodeURIComponent(pathname)}`);
      return;
    }
    setDialogOpen(true);
  };

  return (
    <article className="group relative h-full rounded-[3px] bg-white text-[15px]">
      <Link href={ROUTES.product(product.slug)} className="block text-[#282c3f]">
        <div className="relative h-[280px] px-[15px] pt-12">
          {image ? (
            <span className="relative block size-full">
              <Image
                src={image}
                alt={name}
                fill
                loading={priority ? 'eager' : undefined}
                sizes="280px"
                className="object-contain"
                onError={() => setImageFailed(true)}
              />
            </span>
          ) : (
            <span className="grid size-full place-items-center text-neutral-300">
              <ImageOff className="size-10" aria-hidden />
            </span>
          )}
        </div>

        <div className="relative z-[2] p-2.5 text-center transition-transform duration-[350ms] ease-[cubic-bezier(0.17,0.67,0.21,1)] group-hover:-translate-y-[15px]">
          <RatingStars value={Number(product.avg_rating) || 0} />
          <h3 className="mt-2.5 truncate text-base font-medium">{name}</h3>
          {storeName && (
            <p className="my-[5px] flex items-center justify-center truncate">
              <Image src="/images/icons/sold.png" alt="" width={19} height={17} />
              <span className="pl-[5px] font-medium">
                {t('Sold By')} : <span className="text-[#3a6488]">{titleCase(storeName)}</span>
              </span>
            </p>
          )}
          <p className="my-[5px] truncate">
            <span className="pr-[5px] font-medium">{current}</span>
            {original && (
              <span className="text-[#bfc0c6] line-through">
                <span className="sr-only">{t('Original price')} </span>
                {original}
              </span>
            )}
          </p>
          {details}
        </div>
      </Link>

      <button
        type="button"
        onClick={onHeart}
        aria-label={saved ? t('Saved to a shopping list') : t('Add to shopping list')}
        aria-pressed={saved}
        className="absolute top-0 right-[3px] z-10 inline-flex cursor-pointer px-1.5 py-px"
      >
        <svg width="28" height="28" viewBox="0 0 20 16" aria-hidden className={cn(saved ? 'fill-[#ff4343]' : 'fill-black opacity-20')}>
          <path
            d="M8.695 16.682C4.06 12.382 1 9.536 1 6.065 1 3.219 3.178 1 5.95 1c1.566 0 3.069.746 4.05 1.915C10.981 1.745 12.484 1 14.05 1 16.822 1 19 3.22 19 6.065c0 3.471-3.06 6.316-7.695 10.617L10 17.897l-1.305-1.215z"
            stroke="#FFF"
            fillRule="evenodd"
            opacity=".9"
          />
        </svg>
      </button>

      {dialogOpen && (
        <SaveToListDialog
          open
          onClose={() => setDialogOpen(false)}
          productId={product.product_id ?? product.id}
          listIds={listIds}
          onListIdsChange={setListIds}
        />
      )}
    </article>
  );
}

/** Wrapping row of ListingCards (Angular: category results-base / product-base). */
export function ListingCardGrid({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <ul
      className={cn(
        '-mr-2.5 ml-[3px] flex flex-wrap',
        '[&>li]:mx-2.5 [&>li]:mb-[30px] [&>li]:w-[280px] [&>li]:overflow-hidden [&>li]:hover:shadow-[0_2px_16px_4px_rgb(40_44_63/7%)]',
        // Phones: two per row, hairline grid.
        'max-[480px]:m-0 max-[480px]:[&>li]:m-0 max-[480px]:[&>li]:w-1/2 max-[480px]:[&>li]:border-b-[0.5px] max-[480px]:[&>li]:border-[#d4d5d9] max-[480px]:[&>li:nth-child(odd)]:border-r-[0.5px] max-[480px]:[&>li:nth-child(-n+2)]:border-t',
        className,
      )}
    >
      {children}
    </ul>
  );
}
