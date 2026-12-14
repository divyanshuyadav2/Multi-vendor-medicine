'use client';

import Link from 'next/link';
import { Star } from 'lucide-react';
import { LoaderOverlay } from '@/components/ui/loader-overlay';
import { ROUTES } from '@/config/routes';
import { useAddToCart } from '@/features/product/hooks';
import { storageImageUrl } from '@/features/products/utils';
import { ItemImage } from '@/features/shopping-lists/components/item-image';
import { useT } from '@/i18n/i18n-provider';
import { errorMessage } from '@/lib/api/types';
import { notify } from '@/lib/notify';
import { useHydrated } from '@/lib/use-hydrated';
import { DotLoader } from '../components/list-controls';
import { useReorderProducts } from '../hooks';
import type { ReorderProduct } from '../types';
import { dollars, titleCase } from '../utils';

/** /order/reorder: products bought before, one tap back into the cart (Angular: ReorderComponent). */
export function ReorderView() {
  const t = useT();
  const hydrated = useHydrated();
  const query = useReorderProducts();
  const addToCart = useAddToCart();

  const onAdd = (product: ReorderProduct) =>
    addToCart.mutate(
      {
        product_id: product.product_id,
        quantity: Number(product.quantity) || 1,
        price: Number(product.price) || 0,
        product_variants: 0,
        // The variant bought last time (Angular sent item.attributes).
        selected_attribute: product.attributes ?? [],
        has_any_recurrence: false,
      },
      {
        onSuccess: () => void notify.toast(t('Item successfully added to cart')),
        onError: (error) => void notify.toast(errorMessage(error), 'error'),
      },
    );

  if (!hydrated || query.isPending) return <DotLoader />;
  const products = query.data ?? [];

  return (
    <>
      {addToCart.isPending && <LoaderOverlay />}
      {query.isError ? (
        <p className="my-12 text-center text-sm text-[#565959]">{errorMessage(query.error)}</p>
      ) : products.length === 0 ? (
        <p className="my-12 text-center text-sm text-[#565959]">{t('No products to reorder yet.')}</p>
      ) : (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(180px,1fr))] gap-3.5">
          {products.map((product) => {
            const href = product.slug ? ROUTES.product(product.slug) : null;
            const rating = Number(product.avg_rating);
            const image = <ItemImage src={storageImageUrl(product.featured_image_name, product.featured_dir_name)} alt="" className="h-[177px] w-full border-0 p-0" />;
            return (
              <li
                key={product.product_id}
                className="flex flex-col overflow-hidden rounded-[10px] border border-[#e6e8eb] bg-white shadow-[0_1px_2px_rgba(15,17,17,0.04)] transition-shadow hover:shadow-[0_4px_14px_rgba(53,97,134,0.12)]"
              >
                <div className="px-5 pt-5">
                  {href ? (
                    <Link href={href} target="_blank" tabIndex={-1} aria-hidden>
                      {image}
                    </Link>
                  ) : (
                    image
                  )}
                </div>
                <div className="relative z-[2] bg-white p-2.5 text-center">
                  {rating > 0 && (
                    <span className="inline-flex items-center rounded-[10px] bg-[#1e90ff] py-0.5 pr-1 pl-1.5 text-xs font-medium text-white">
                      {rating}
                      <Star className="ml-[5px] size-[11px] fill-current" aria-hidden />
                    </span>
                  )}
                  <p className="mt-2.5 truncate text-sm font-medium">
                    {href ? (
                      <Link href={href} target="_blank" className="text-inherit hover:text-brand-orange hover:no-underline">
                        {titleCase(product.product_name)}
                      </Link>
                    ) : (
                      titleCase(product.product_name)
                    )}
                  </p>
                  <p className="my-[5px] truncate">
                    <span className="pr-[5px] font-medium text-[#282c3f]">{dollars(product.discount_price || product.price)}</span>
                    {product.discount_price && <span className="text-[#bfc0c6] line-through">{dollars(product.price)}</span>}
                  </p>
                  <button
                    type="button"
                    onClick={() => onAdd(product)}
                    disabled={addToCart.isPending}
                    className="cursor-pointer px-2.5 pt-2.5 font-semibold text-[#526cd0] uppercase hover:underline disabled:opacity-60"
                  >
                    {t('Add To Cart')}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
