'use client';

import { useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import DOMPurify from 'dompurify';
import { PackageX, RotateCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/config/routes';
import { useSession } from '@/features/auth/session-provider';
import { parseListIds, storageImageUrl } from '@/features/products/utils';
import { offerForProduct } from '@/features/recurring/api';
import { SaveToListDialog } from '@/features/shopping-lists/components/save-to-list-dialog';
import { useT } from '@/i18n/i18n-provider';
import { ApiError, errorMessage } from '@/lib/api/types';
import { cn } from '@/lib/cn';
import { titleCase } from '@/lib/format';
import { notify } from '@/lib/notify';
import { productApi } from '../api';
import { FaIcon } from '../components/fa-icon';
import { ProductGallery } from '../components/product-gallery';
import { ProductReviews, RatingPopup, REVIEWS_ID } from '../components/product-reviews';
import { PurchasePanel } from '../components/purchase-panel';
import { StoreInfo } from '../components/store-info';
import { MedicineMeta, SameSaltBrands } from '../components/medicine-extras';
import { useProductDetails, useProductOffers } from '../hooks';
import { attributeGroups, stockState, withVariant } from '../pricing';
import type { ProductDetails } from '../types';

const boxClass = 'rounded-[3px] border border-[#e2e2e2] p-[15px]';

/** Vendor-written HTML, sanitised (Angular: .pd-txt.rich-html). */
function RichText({ html }: { html: string }) {
  const clean = useMemo(() => DOMPurify.sanitize(html, { USE_PROFILES: { html: true } }), [html]);
  return (
    <div
      className="text-[12px] leading-normal text-[#333] [&_li]:mb-[0.35em] [&_li]:list-item [&_ol]:my-[0.5em] [&_ol]:list-decimal [&_ol]:pl-[1.4em] [&_p]:mb-[0.5em] [&_p]:pb-[15px] [&_p]:text-[14px] [&_p]:leading-[22px] [&_ul]:my-[0.5em] [&_ul]:list-disc [&_ul]:pl-[1.4em]"
      dangerouslySetInnerHTML={{ __html: clean }}
    />
  );
}

function ShareLinks({ url, title, image }: { url: string; title: string; image?: string | null }) {
  const t = useT();
  const u = encodeURIComponent(url);
  const links = [
    {
      label: t('Share by email'),
      href: `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(`${t('Check out this product')}: ${url}`)}`,
      icon: <FaIcon name="envelope" className="text-[20px] text-[#007bff]" />,
    },
    {
      label: 'Facebook',
      href: `https://www.facebook.com/sharer.php?u=${u}`,
      icon: <FaIcon name="facebook" className="text-[20px] text-[#346186]" />,
    },
    {
      label: 'X',
      href: `https://twitter.com/share?url=${u}&text=${encodeURIComponent(title)}`,
      icon: (
        <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden className="block">
          <path
            fill="currentColor"
            d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"
          />
        </svg>
      ),
    },
    {
      label: 'Pinterest',
      href: `https://pinterest.com/pin/create/button/?url=${u}${image ? `&media=${encodeURIComponent(image)}` : ''}&description=${encodeURIComponent(title)}`,
      icon: <FaIcon name="pinterest" className="text-[20px] text-[#bd081c]" />,
    },
  ];
  return (
    <div className="leading-5">
      {links.map((link) => (
        <a
          key={link.label}
          href={link.href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={link.label}
          title={link.label}
          className="mx-[5px] inline-flex align-middle text-black max-lg:mx-0 max-lg:p-1.5"
        >
          {link.icon}
        </a>
      ))}
    </div>
  );
}

/** "0 ★★★ 12 reviews" with the breakdown popup on hover or click. */
function RatingLine({ product, onLevel }: { product: ProductDetails; onLevel: (level: number | null) => void }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const average = Number(product.avg_rating ?? 0);
  const show = () => {
    clearTimeout(closeTimer.current);
    setOpen(true);
  };
  const hide = () => {
    closeTimer.current = setTimeout(() => setOpen(false), 150);
  };
  const select = (level: number | null) => {
    setOpen(false);
    onLevel(level);
    document.getElementById(REVIEWS_ID)?.scrollIntoView({ behavior: 'smooth' });
  };
  const text = 'inline-block pt-0.5 pl-[3px] text-[13px] text-[#346186]';
  return (
    <div className="relative flex items-center" onMouseEnter={show} onMouseLeave={hide}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-label={`${t('Rating')} ${product.avg_rating || 0} / 5`}
        className="flex cursor-pointer items-center gap-1"
      >
        <span className={cn(text, 'mr-[2.5px]')}>{product.avg_rating || 0}</span>
        <span className="inline-block align-middle">
          {[1, 2, 3, 4, 5]
            .filter((star) => average >= star)
            .map((star) => (
              <Image key={star} src="/images/icons/star.png" alt="" width={11} height={11} className="mr-[3px] inline-block align-middle" />
            ))}
        </span>
      </button>
      <button type="button" onClick={() => select(null)} className={cn(text, 'ml-[5px] cursor-pointer')}>
        {product.total_reviews || 0} {t('reviews')}
      </button>
      {open && <RatingPopup product={product} onSelect={select} />}
    </div>
  );
}

export function ProductSkeleton() {
  return (
    <div aria-hidden className="bs-container py-10">
      <div className="mb-2.5 h-5 w-80 animate-pulse rounded bg-neutral-100" />
      <div className={cn(boxClass, 'grid gap-8 lg:grid-cols-2')}>
        <div className="h-[420px] animate-pulse rounded bg-neutral-100" />
        <div className="space-y-4">
          <div className="h-7 w-3/4 animate-pulse rounded bg-neutral-200" />
          <div className="h-4 w-40 animate-pulse rounded bg-neutral-200" />
          <div className="h-16 animate-pulse rounded-[10px] bg-neutral-100" />
          <div className="h-10 w-32 animate-pulse rounded bg-neutral-200" />
          <div className="h-12 animate-pulse rounded bg-neutral-100" />
        </div>
      </div>
    </div>
  );
}

function ProductContent({ base }: { base: ProductDetails }) {
  const t = useT();
  const router = useRouter();
  const pathname = usePathname();
  const { session } = useSession();
  const groups = useMemo(() => attributeGroups(base.attr), [base.attr]);
  const [selected, setSelected] = useState<Record<number, number>>({});
  const [level, setLevel] = useState<number | null>(null);
  const [listIds, setListIds] = useState(() => parseListIds(base.added_shopping_list_ids));
  const [listOpen, setListOpen] = useState(false);
  const { data: offers = [], isPending: offersLoading } = useProductOffers(base.product_id);

  // The variant API is asked on every pick, with the values chosen so far (single-value attributes count as chosen),
  // so price, stock and images follow each choice. Angular only asked once every attribute had a value.
  const selection = groups.map((group) => ({
    attribute_id: group.id,
    attribute_value_id: selected[group.id] ?? (group.values.length === 1 ? group.values[0].attribute_value_id : undefined),
  }));
  const chosen = selection.filter((item): item is { attribute_id: number; attribute_value_id: number } => item.attribute_value_id !== undefined);
  const complete = groups.length > 0 && chosen.length === groups.length;
  const { data: variant = null } = useQuery({
    queryKey: ['product', 'variant', base.product_id, chosen],
    queryFn: () => productApi.variant(base.product_id, chosen),
    enabled: Object.keys(selected).length > 0 || complete,
    // Keep showing the last match while the next pick loads, instead of flashing the base product.
    placeholderData: keepPreviousData,
    staleTime: 60_000,
  });

  const product = withVariant(base, variant);
  const stock = stockState(product.status, product.total_quantity);
  const overlay = stock.kind === 'unavailable' ? t('Unavailable') : stock.kind === 'out' ? t('Out of stock') : undefined;
  // Angular prints the name as entered.
  const name = product.product_name;
  const images = (
    product.gallery?.length
      ? product.gallery
      : product.featured_image_name
        ? [{ image_name: product.featured_image_name, dir_name: product.featured_dir_name }]
        : []
  )
    .map((image) => storageImageUrl(image.image_name, image.dir_name))
    .filter((src): src is string => Boolean(src))
    .map((src, i) => ({ src, alt: i === 0 ? name : `${name} (${i + 1})` }));
  // This site's own address (the API's `app_web_url` points at a staging host).
  const shareUrl = `${typeof window !== 'undefined' ? window.location.origin : ''}${ROUTES.product(product.slug)}`;
  // Angular: three columns while a recurring offer exists (or is loading), else two.
  const threeColumns = offersLoading || Boolean(offerForProduct(offers, product.product_id)?.plans.length);
  // Tablets: image and details side by side; phones: one column.
  const column = threeColumns ? 'md:max-lg:w-1/2 lg:w-1/3' : 'md:max-lg:w-1/2 lg:w-1/2';

  const onLists = () => {
    if (!session) {
      void notify.toast(t('Please sign in to access Shopping Lists'), 'info');
      router.push(`${ROUTES.login}?returnUrl=${encodeURIComponent(pathname)}`);
      return;
    }
    setListOpen(true);
  };

  return (
    // Below 1024px: tighter top spacing, one-line scrolling breadcrumb, borderless top box.
    <div className="bs-container py-10 max-lg:pt-4 max-md:pb-24">
      <div className="flex items-center justify-between gap-3">
        <nav aria-label={t('Breadcrumb')} className="min-w-0 max-lg:flex-1">
          <ol className="mb-2.5 flex flex-wrap max-lg:flex-nowrap max-lg:overflow-x-auto max-lg:whitespace-nowrap max-lg:[scrollbar-width:none]">
            <li className="flex text-[13px] text-[#7b7b7b]">{t('All Categories')}</li>
            {product.sub_categories?.map((category) => (
              <li
                key={category.slug}
                className="relative flex pl-[15px] before:absolute before:top-0 before:left-[3px] before:text-[#6c757d] before:content-['›']"
              >
                <Link href={ROUTES.category(category.slug)} className="text-[13px] text-[#7b7b7b]">
                  {titleCase(category.category_name)}
                </Link>
              </li>
            ))}
          </ol>
        </nav>
        <ShareLinks url={shareUrl} title={name} image={images[0]?.src} />
      </div>

      <div className={cn(boxClass, 'max-lg:border-0 max-lg:p-0')}>
        <div className="flex flex-wrap">
          <div className={cn('relative z-[1] w-full min-w-0 pr-[15px] max-md:pr-0 md:max-lg:w-1/2', column)}>
            <ProductGallery
              images={images}
              title={name}
              storeName={product.store_name ?? undefined}
              overlay={overlay}
              listed={listIds.length > 0}
              onHeart={onLists}
            />
          </div>

          <PurchasePanel
            key={product.product_id}
            product={product}
            // Only a full selection names the exact variant to put in the cart.
            variantId={complete ? (variant?.id ?? null) : null}
            groups={groups}
            selected={selected}
            onSelect={(attributeId, valueId) => setSelected((current) => ({ ...current, [attributeId]: valueId }))}
            offers={offers}
            offersLoading={offersLoading}
            onLists={onLists}
            columnClass={column}
          >
            <h1 className="text-[20px] leading-7 font-semibold">{name}</h1>
            <RatingLine product={product} onLevel={setLevel} />
            <MedicineMeta product={product} />
            <StoreInfo product={product} />
          </PurchasePanel>
        </div>
      </div>

      <h2 className="mt-[15px] mb-4 text-[20px] leading-6">
        <strong>{t('Product Details')}</strong>
      </h2>
      <div className={boxClass}>
        <h3 className="mb-3 text-[16px] leading-5">
          <strong>{t('About the item')}</strong>
        </h3>
        <RichText html={product.description ?? ''} />
      </div>
      {product.specification && (
        <div className={cn(boxClass, 'mt-[15px]')}>
          <h3 className="mb-3 text-[16px] leading-5">
            <strong>{t('Specification')}</strong>
          </h3>
          <RichText html={product.specification} />
        </div>
      )}

      <SameSaltBrands productId={product.product_id} saltName={product.salt?.name} />

      <ProductReviews product={product} level={level} onLevel={setLevel} />

      {listOpen && <SaveToListDialog open onClose={() => setListOpen(false)} productId={product.product_id} listIds={listIds} onListIdsChange={setListIds} />}
    </div>
  );
}

/** /product/:slug (Angular: ProductComponent). */
export function ProductView({ slug }: { slug: string }) {
  const t = useT();
  const { data, isPending, isError, error, refetch, isFetching } = useProductDetails(slug);

  if (isPending) return <ProductSkeleton />;
  if (isError) {
    const notFound = error instanceof ApiError && error.httpStatus === undefined;
    return (
      <div className="mt-16 bs-container text-center">
        <PackageX className="mx-auto size-14 text-neutral-300" aria-hidden />
        <h1 className="mt-3 text-xl font-bold">{notFound ? t('Product not found') : errorMessage(error)}</h1>
        {notFound ? (
          <Link href={ROUTES.home} className="mt-4 inline-block text-brand-blue hover:underline">
            {t('Continue Shopping')}
          </Link>
        ) : (
          <Button variant="navy" className="mt-4" loading={isFetching} onClick={() => void refetch()}>
            <RotateCw className="size-4" aria-hidden />
            {t('Try again')}
          </Button>
        )}
      </div>
    );
  }
  return <ProductContent key={data.product.product_id} base={data.product} />;
}
