'use client';

import { useState, type ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ImageOff, Star } from 'lucide-react';
import { ROUTES } from '@/config/routes';
import { useSession } from '@/features/auth/session-provider';
import type { ProductSummary } from '@/features/products/types';
import { formatPrice, parseListIds, storageImageUrl } from '@/features/products/utils';
import { SaveToListDialog } from '@/features/shopping-lists/components/save-to-list-dialog';
import { useT } from '@/i18n/i18n-provider';
import { apiMessage, errorMessage } from '@/lib/api/types';
import { titleCase } from '@/lib/format';
import { notify } from '@/lib/notify';
import { cartApi } from '../api';
import { cartKeys, useCartActions, useCartOwner, useSaveForLater } from '../hooks';
import type { ListProduct } from '../types';

/** Section heading (Angular: ._ltd with h3 23px). */
function RailHeader({ title, link }: { title: string; link?: ReactNode }) {
  return (
    <div className="mt-6 mb-5 flex items-center justify-between border-b border-[#b4b7b7] pb-2.5 [section+section_&]:mt-[35px]">
      <h2 className="text-[23px] leading-7 font-bold tracking-[0.5px] text-text">{title}</h2>
      {link}
    </div>
  );
}

/** Product tile used under the cart (Angular: product-base/_prBox with an optional action). */
function RailCard({
  href,
  image,
  name,
  price,
  rating,
  action,
  list,
}: {
  href: string;
  image: string | null;
  name: string;
  price: string;
  rating?: number | null;
  action?: ReactNode;
  /** Shows the shopping-list heart for this product. */
  list?: { productId: number; listIds?: string | null };
}) {
  const t = useT();
  const router = useRouter();
  const pathname = usePathname();
  const { session } = useSession();
  const [failed, setFailed] = useState(false);
  const [listIds, setListIds] = useState(() => parseListIds(list?.listIds));
  const [listOpen, setListOpen] = useState(false);
  const onHeart = () => {
    if (!session) {
      void notify.toast(t('Please sign in to access Shopping Lists'), 'info');
      router.push(`${ROUTES.login}?returnUrl=${encodeURIComponent(pathname)}`);
      return;
    }
    setListOpen(true);
  };
  return (
    <div className="relative h-full rounded-[3px] border border-[#e2e2e2] bg-white p-5 transition-shadow hover:shadow-[0_2px_16px_4px_rgb(40_44_63/7%)]">
      {list && (
        <>
          <button
            type="button"
            onClick={onHeart}
            aria-label={listIds.length ? t('Saved to a shopping list') : t('Add to shopping list')}
            aria-pressed={listIds.length > 0}
            className="absolute top-0 right-[3px] z-10 inline-flex cursor-pointer px-1.5 py-px"
          >
            <svg width="28" height="28" viewBox="0 0 20 16" aria-hidden className={listIds.length ? 'fill-[#ff4343]' : 'fill-black opacity-20'}>
              <path
                d="M8.695 16.682C4.06 12.382 1 9.536 1 6.065 1 3.219 3.178 1 5.95 1c1.566 0 3.069.746 4.05 1.915C10.981 1.745 12.484 1 14.05 1 16.822 1 19 3.22 19 6.065c0 3.471-3.06 6.316-7.695 10.617L10 17.897l-1.305-1.215z"
                stroke="#FFF"
                fillRule="evenodd"
                opacity=".9"
              />
            </svg>
          </button>
          {listOpen && <SaveToListDialog open onClose={() => setListOpen(false)} productId={list.productId} listIds={listIds} onListIdsChange={setListIds} />}
        </>
      )}
      <Link href={href} className="block">
        <div className="relative h-[177px]">
          {image && !failed ? (
            <Image src={image} alt={name} fill sizes="(min-width: 768px) 23vw, 50vw" className="object-contain" onError={() => setFailed(true)} />
          ) : (
            <span className="grid size-full place-items-center text-neutral-300">
              <ImageOff className="size-10" aria-hidden />
            </span>
          )}
        </div>
        <div className="px-2.5 pt-2.5 text-center text-[15px]">
          {rating !== undefined && (
            <span className="inline-flex items-center gap-0.5 rounded-[10px] bg-[#1e90ff] py-0.5 pr-1 pl-1.5 text-xs font-medium text-white">
              {rating ?? 0}
              <Star className="size-2.5 fill-current" aria-hidden />
            </span>
          )}
          <h3 className="mt-2.5 truncate text-base leading-5">{name}</h3>
          <p className="mt-[21px] mb-[5px] font-medium text-[#282c3f]">{price}</p>
        </div>
      </Link>
      {action}
    </div>
  );
}

const actionClassName =
  'mt-2 flex w-full cursor-pointer items-center justify-center gap-1.5 rounded bg-[#356186] px-[15px] py-2.5 text-[15px] font-semibold text-white uppercase disabled:opacity-60';

function Row({ children }: { children: ReactNode }) {
  // Angular showed four per view in a slider; here they scroll sideways when they don't fit.
  return <ul className="grid auto-cols-[minmax(200px,1fr)] grid-flow-col gap-5 overflow-x-auto px-2.5 pb-2 md:auto-cols-[258px]">{children}</ul>;
}

function SaveForLaterRail() {
  const t = useT();
  const { data = [] } = useSaveForLater();
  const { moveToCart } = useCartActions();
  if (!data.length) return null;
  return (
    <section aria-label={t('Save for Later')}>
      <RailHeader title={t('Save for Later')} />
      <Row>
        {data.map((item) => (
          <li key={item.cartId}>
            <RailCard
              href={ROUTES.product(item.slug)}
              image={storageImageUrl(item.image, item.imageDir)}
              name={titleCase(item.productName)}
              price={formatPrice(item.price)}
              action={
                <button
                  type="button"
                  disabled={moveToCart.isPending}
                  onClick={() =>
                    moveToCart.mutate(item.cartId, {
                      onSuccess: (response) => void notify.toast(response.message || t('Item moved to cart'), 'success'),
                      onError: (error) => void notify.error(apiMessage(error, t('Unable to move to cart'))),
                    })
                  }
                  className={actionClassName}
                >
                  <Image src="/images/icons/cart.png" alt="" width={14} height={14} className="size-3.5" />
                  {t('Move to Cart')}
                </button>
              }
            />
          </li>
        ))}
      </Row>
    </section>
  );
}

function ListsRail({ products }: { products: ListProduct[] }) {
  const t = useT();
  const owner = useCartOwner();
  const queryClient = useQueryClient();
  const add = useMutation({
    mutationFn: (row: ListProduct) =>
      cartApi.save(owner(), {
        product_id: row.product_id,
        quantity: 1,
        // Angular sent the product price (the API applies the discount).
        price: Number(row.product?.price) || 0,
        product_variants: 0,
        selected_attribute: [],
        has_any_recurrence: false,
      }),
    onSuccess: (response) => {
      void notify.toast(response.message || t('Item successfully added to cart'), 'success');
      void queryClient.invalidateQueries({ queryKey: cartKeys.all });
    },
    onError: (error) => void notify.error(errorMessage(error)),
  });

  return (
    <section aria-label={t('Items In Your Lists')}>
      <RailHeader
        title={t('Items In Your Lists')}
        link={
          <Link href={ROUTES.shoppingList} className="text-[15px] tracking-[0.5px] text-[#0078ff] hover:underline">
            {t('See shopping lists')}
          </Link>
        }
      />
      {products.length > 0 && (
        <Row>
          {products.map((row) => {
            const description = row.product!.product_description!;
            return (
              <li key={row.product_id}>
                <RailCard
                  href={ROUTES.product(description.slug)}
                  image={storageImageUrl(description.featured_image_name, description.featured_dir_name)}
                  name={titleCase(description.product_name)}
                  price={formatPrice(row.product?.price)}
                  rating={row.product?.avg_rating ?? 0}
                  list={{ productId: row.product_id, listIds: row.product?.added_shopping_list_ids }}
                  action={
                    <button type="button" disabled={add.isPending} onClick={() => add.mutate(row)} className={actionClassName}>
                      <Image src="/images/icons/cart.png" alt="" width={14} height={14} className="size-3.5" />
                      {t('Add To Cart')}
                    </button>
                  }
                />
              </li>
            );
          })}
        </Row>
      )}
    </section>
  );
}

/**
 * Rows under the cart (Angular: CartProductListComponent). Like Angular, the
 * lists heading only appears together with "Customers Also Viewed".
 */
export function CartRails({ listProducts, alsoViewed }: { listProducts: ListProduct[]; alsoViewed: ProductSummary[] }) {
  const t = useT();
  return (
    <div className="bs-container">
      <SaveForLaterRail />
      {alsoViewed.length > 0 && (
        <>
          <ListsRail products={listProducts} />
          <section aria-label={t('Customers Also Viewed')}>
            <RailHeader title={t('Customers Also Viewed')} />
            <Row>
              {alsoViewed.map((product) => (
                <li key={product.id}>
                  <RailCard
                    href={ROUTES.product(product.slug)}
                    image={storageImageUrl(product.featured_image_name, product.featured_dir_name)}
                    name={titleCase(product.product_name)}
                    price={formatPrice(product.price)}
                    rating={product.avg_rating ?? 0}
                    list={{ productId: product.product_id ?? product.id, listIds: product.added_shopping_list_ids }}
                  />
                </li>
              ))}
            </Row>
          </section>
        </>
      )}
    </div>
  );
}
