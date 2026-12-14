'use client';

import { useState, type ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ImageOff, Star } from 'lucide-react';
import { ROUTES } from '@/config/routes';
import { useSession } from '@/features/auth/session-provider';
import { SaveToListDialog } from '@/features/shopping-lists/components/save-to-list-dialog';
import { useT } from '@/i18n/i18n-provider';
import { titleCase } from '@/lib/format';
import { notify } from '@/lib/notify';
import type { ProductSummary } from '../types';
import { parseListIds, productPricing, reviewCount, storageImageUrl } from '../utils';

interface ProductCardProps {
  product: ProductSummary;
  /** Shows the "Best Sellers" ribbon. */
  bestSeller?: boolean;
  /** Set for cards visible on first paint (above the fold). */
  priority?: boolean;
  /** Extra lines under the price (e.g. matched colours, stock). */
  details?: ReactNode;
}

/** Product tile used in every listing (Angular: SingleProductComponent). */
export function ProductCard({ product, bestSeller, priority, details }: ProductCardProps) {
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

  const onHeart = () => {
    if (!session) {
      void notify.toast(t('Please sign in to access Shopping Lists'), 'info');
      router.push(`${ROUTES.login}?returnUrl=${encodeURIComponent(pathname)}`);
      return;
    }
    setDialogOpen(true);
  };

  // Layout and colours follow Angular's _prBox / cartFiller-base-* styles.
  return (
    <article className="group relative h-full overflow-hidden rounded-[3px] border border-[#e2e2e2] bg-white text-[15px] transition-shadow hover:shadow-[0_2px_16px_4px_rgb(40_44_63/7%)]">
      <Link href={ROUTES.product(product.slug)} className="block h-full p-5 max-[480px]:p-2.5 max-[480px]:pt-5">
        {bestSeller && (
          <span className="absolute top-0 left-0 z-10 bg-[#346186] px-2.5 py-[3px] text-[10px] leading-5 font-medium text-white">{t('Best Sellers')}</span>
        )}

        <div className="relative h-[177px] overflow-hidden max-[480px]:h-[130px]">
          {image ? (
            <Image
              src={image}
              alt={name}
              fill
              loading={priority ? 'eager' : undefined}
              sizes="(min-width: 768px) 23vw, (min-width: 481px) 23vw, 45vw"
              className="translate-y-2.5 object-contain transition-transform duration-[400ms] ease-in-out group-hover:translate-y-0"
              onError={() => setImageFailed(true)}
            />
          ) : (
            <div className="grid size-full place-items-center bg-neutral-50 text-neutral-300">
              <ImageOff className="size-10" aria-hidden />
            </div>
          )}
        </div>

        <div className="relative z-[2] bg-white px-2.5 pt-2.5 text-center max-[480px]:px-0">
          <span className="inline-flex items-center">
            <span className="inline-flex items-center rounded-[10px] bg-[#1e90ff] py-0.5 pr-1 pl-1.5 text-xs leading-normal font-medium text-white">
              {product.avg_rating || 0}
              <Star className="mt-0.5 ml-0.5 size-2.5 fill-current" aria-hidden />
            </span>
            <span className="ml-1.5 text-xs leading-5 font-medium text-[#878787]">({reviewCount(product)})</span>
            <span className="sr-only">
              {t('Rating')} {product.avg_rating || 0} / 5, {reviewCount(product)} {t('reviews')}
            </span>
          </span>

          {product.prescription_required === true && (
            <span className="mt-2 inline-block rounded bg-red-100 px-1.5 py-px text-[10px] font-semibold text-red-700">{t('Rx Required')}</span>
          )}
          <h3 className="mt-2.5 truncate text-base leading-5 font-normal text-text max-[480px]:mt-2 max-[480px]:text-sm">{name}</h3>

          <p className="my-[5px] truncate max-[480px]:text-sm">
            <span className="pr-[5px] font-medium text-[#282c3f]">{current}</span>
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
        <svg width="28" height="28" viewBox="0 0 20 16" aria-hidden className={saved ? 'fill-[#ff4343]' : 'fill-black opacity-20'}>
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
