'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ImageOff } from 'lucide-react';
import { ROUTES } from '@/config/routes';
import { useT } from '@/i18n/i18n-provider';
import { titleCase } from '@/lib/format';
import type { ProductSummary } from '../types';
import { formatPrice, storageImageUrl } from '../utils';

/**
 * Bordered tile of the "See More" listing (Angular: BrowseComponent's own
 * markup): whole stars, "(rating)", raw product name, bold seller, small prices.
 */
export function BrowseCard({ product, priority }: { product: ProductSummary; priority?: boolean }) {
  const t = useT();
  const [failed, setFailed] = useState(false);
  const image = failed ? null : storageImageUrl(product.featured_image_name, product.featured_dir_name);
  const rating = Number(product.avg_rating) || 0;
  const seller = product.sold_by || product.store_name;

  return (
    <Link href={ROUTES.product(product.slug)} className="mx-[5px] my-2.5 block rounded-[3px] border border-[#e2e2e2] p-5 text-[15px] text-link">
      <div className="relative h-[177px]">
        {image ? (
          <Image
            src={image}
            alt={product.product_name}
            fill
            loading={priority ? 'eager' : undefined}
            sizes="(min-width: 768px) 18vw, 100vw"
            className="object-contain"
            onError={() => setFailed(true)}
          />
        ) : (
          <span className="grid size-full place-items-center text-neutral-300">
            <ImageOff className="size-10" aria-hidden />
          </span>
        )}
      </div>
      <div className="mt-[15px]">
        <p className="flex items-center justify-center gap-px">
          {Array.from({ length: Math.min(5, Math.floor(rating)) }, (_, i) => (
            <Image key={i} src="/images/icons/star.png" alt="" width={11} height={11} />
          ))}
          <span className="sr-only">{rating} / 5</span>
          <span aria-hidden>({product.avg_rating ?? 0})</span>
        </p>
        <h3 className="my-2.5 truncate text-[#212529]">{product.product_name}</h3>
        {seller && (
          <p className="flex items-center justify-center truncate font-bold">
            <Image src="/images/icons/sold.png" alt="" width={19} height={17} />
            <span className="ml-[5px]">{t('Sold By')} :</span>
            <span className="ml-1 text-[#346186]">{titleCase(seller)}</span>
          </p>
        )}
        <p className="mt-2 text-center text-[10px]">
          {product.discount_price && <span className="mr-2.5 font-semibold">{formatPrice(product.discount_price)}</span>}
          <span className="text-[#6f6f6f] line-through">{formatPrice(product.price)}</span>
        </p>
      </div>
    </Link>
  );
}
