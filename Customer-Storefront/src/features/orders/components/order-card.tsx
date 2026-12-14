'use client';

import { useState, type ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Calendar, ChevronDown, ChevronUp, Clock, MapPin, Store, Truck, XCircle } from 'lucide-react';
import { ROUTES } from '@/config/routes';
import { ItemImage } from '@/features/shopping-lists/components/item-image';
import { useI18n } from '@/i18n/i18n-provider';
import { cn } from '@/lib/cn';
import { notify } from '@/lib/notify';
import { useCancelOrder } from '../hooks';
import type { OrderItem } from '../types';
import {
  addressLine,
  amount,
  deliveryDate,
  discountLabel,
  dollars,
  isCancellable,
  isPickup,
  longDate,
  longDateTime,
  mediumDate,
  orderNumber,
  pickupOf,
  pickupOtp,
  productImage,
  stateName,
  storeInfo,
  titleCase,
} from '../utils';
import { PickupOtp } from './pickup-pass';
import { PolicyLink } from './policy-dialog';
import { SoldBy } from './sold-by';

/** Which tab the card is on: each shows Angular's extras for that tab. */
export type OrderCardVariant = 'all' | 'open' | 'closed' | 'cancelled' | 'reviews';

const STATUS_STYLE: Record<string, string> = {
  ordered: 'bg-[#e8f1fb] text-[#1d4ed8]',
  packed: 'bg-[#e8f1fb] text-[#1d4ed8]',
  shipped: 'bg-[#e8f1fb] text-[#1d4ed8]',
  delivered: 'bg-[#e8f8ef] text-[#15803d]',
  closed: 'bg-[#e8f8ef] text-[#15803d]',
  cancelled: 'bg-[#fdecec] text-[#b91c1c]',
};

export function StatusBadge({ status }: { status: string }) {
  const { t } = useI18n();
  // The Open tab called "ordered" items "Open" (Angular).
  return (
    <span
      className={cn('inline-flex w-fit items-center rounded-full px-2.5 py-[3px] text-xs font-bold', STATUS_STYLE[status] ?? 'bg-[#eef2f6] text-[#356186]')}
    >
      {t(titleCase(status))}
    </span>
  );
}

const outlineButton =
  'inline-flex h-9 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-[#d5d9d9] bg-white px-3.5 text-[12.5px] font-semibold text-[#0f1111] hover:border-[#356186] hover:text-[#356186] hover:no-underline';

/** One order: header, its products, price breakdown and delivery / pickup strip (Angular: .order-group). */
export function OrderCard({ orderId, items, variant }: { orderId: string; items: OrderItem[]; variant: OrderCardVariant }) {
  const { t, language } = useI18n();
  const [collapsed, setCollapsed] = useState(false);
  const cancel = useCancelOrder();
  const first = items[0];
  const cancellable = items.filter(isCancellable);
  const showCancel = (variant === 'all' || variant === 'open') && cancellable.length > 0;

  const onCancel = async () => {
    const confirmed = await notify.confirm(t('Cancel this order?'), `${t('Order #')}${orderId}`, t('Cancel Order'), t('Keep order'));
    if (!confirmed) return;
    try {
      // Every product of the order that can still be cancelled (the API cancels one item at a time).
      for (const item of cancellable) await cancel.mutateAsync(item.id);
      void notify.toast(t('Order cancelled'));
    } catch (error) {
      void notify.toast(error instanceof Error ? error.message : t('Unable to cancel the order'), 'error');
    }
  };

  return (
    <div className="overflow-hidden rounded-xl border border-[#e6e8eb] bg-white shadow-[0_1px_3px_rgba(15,17,17,0.06)]">
      <div
        // Clicking the bar folds the order (Angular); the chevron is the keyboard / screen-reader control.
        onClick={() => setCollapsed(!collapsed)}
        className="flex cursor-pointer flex-wrap items-center justify-between gap-3 border-b border-[#e0e5eb] bg-[#f0f4f8] px-[18px] py-3.5 select-none hover:bg-[#e8eef5]"
      >
        <div className="flex flex-wrap items-center gap-x-3.5 gap-y-2">
          <span className="text-sm font-bold text-brand-navy">
            {t('Order #')}
            {orderId}
          </span>
          <span className="rounded-full bg-[#e6eef5] px-[9px] py-0.5 text-xs font-semibold text-[#6b7280]">
            {items.length} {t(items.length > 1 ? 'items' : 'item')}
          </span>
          <StatusBadge status={first.status} />
          <span className="text-xs text-[#6b7280]">{mediumDate(first.orderDate, language)}</span>
        </div>
        <div className="flex items-center gap-2.5" onClick={(event) => event.stopPropagation()}>
          {showCancel && (
            <button
              type="button"
              onClick={onCancel}
              disabled={cancel.isPending}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#f5c2c2] bg-white px-3.5 text-[12.5px] font-semibold text-[#b91c1c] transition-colors hover:border-[#b91c1c] hover:bg-[#fdecec] disabled:opacity-60"
            >
              <XCircle className="size-3.5" aria-hidden />
              {t('Cancel Order')}
            </button>
          )}
          <Link href={ROUTES.orderDetails(orderId, first.id)} className={outlineButton}>
            {variant === 'closed' || variant === 'cancelled' || variant === 'reviews' ? (
              t('Order details')
            ) : (
              <>
                <Image src="/images/orders/target.png" alt="" width={16} height={16} className="size-4" />
                {t('Track Order')}
              </>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setCollapsed(!collapsed)}
            aria-expanded={!collapsed}
            aria-label={`${collapsed ? t('Show items') : t('Hide items')}: ${t('Order #')}${orderId}`}
            className="grid size-7 cursor-pointer place-items-center rounded-full border border-[#d5d9d9] bg-white text-[#356186] hover:border-[#356186]"
          >
            {collapsed ? <ChevronDown className="size-3.5" strokeWidth={2.5} aria-hidden /> : <ChevronUp className="size-3.5" strokeWidth={2.5} aria-hidden />}
          </button>
        </div>
      </div>

      {!collapsed && (
        <div className="flex flex-col">
          {items.map((item) => (
            <ItemRow key={item.id} item={item} variant={variant} />
          ))}
        </div>
      )}

      <PriceBreakdown item={first} />
      <FulfilmentStrip item={first} />
      {cancel.isPending && <span className="sr-only">{t('Loading...')}</span>}
    </div>
  );
}

function Aside({ label, children, muted }: { label: string; children: ReactNode; muted?: boolean }) {
  return (
    <div className={cn('flex flex-col gap-[3px]', muted && 'opacity-60')}>
      <span className="text-[10.5px] font-bold tracking-[0.4px] text-[#6b7280] uppercase">{label}</span>
      {children}
    </div>
  );
}

const asideValue = 'text-[13px] leading-[1.3] font-bold text-[#0f1111]';
const asideSub = 'text-xs text-[#565959]';

function ItemRow({ item, variant }: { item: OrderItem; variant: OrderCardVariant }) {
  const { t, language } = useI18n();
  const pickup = isPickup(item);
  const details = pickupOf(item);
  const address = item.address;
  const when = deliveryDate(item);
  const product = item.product;
  const productHref = product?.slug ? ROUTES.product(product.slug) : null;
  const delivered = item.status === 'delivered';

  return (
    <article className="grid grid-cols-[90px_minmax(0,1fr)] items-start gap-4 border-b border-[#eef0f2] p-4 last:border-b-0 md:grid-cols-[110px_minmax(0,1fr)_minmax(160px,220px)]">
      <ItemImage src={productImage(item)} alt="" className="size-[90px] rounded-lg border-[#eef0f2] bg-[#fafafa] p-0 md:size-[110px]" />

      <div className="min-w-0">
        <p className="mb-2 text-[14.5px] leading-[1.35] font-bold wrap-anywhere text-[#0f1111]">{product?.product_name || '—'}</p>
        <p className="mb-1.5 text-[13px] text-[#565959]">
          {t('Quantity')}: <span className="text-[#356186]">{item.quantity || item.price_details?.quantity || 1}</span>
        </p>
        <SoldBy item={item} />
        <p className="mt-2.5 text-[15.5px] font-bold text-[#0f1111]">{dollars(product?.price || item.price)}</p>

        {variant === 'open' && <PolicyLink />}
        {(variant === 'closed' || variant === 'reviews') && productHref && (
          <Link
            href={productHref}
            className="mt-2.5 inline-flex h-8 items-center rounded-md border border-[#d5d9d9] px-3.5 text-xs font-semibold text-[#0f1111] hover:border-[#356186] hover:text-[#356186] hover:no-underline"
          >
            {t('Reorder')}
          </Link>
        )}
      </div>

      <div className="col-span-full flex flex-col gap-3 border-t border-dashed border-[#e2e5e9] pt-3 md:col-span-1 md:border-t-0 md:border-l md:pt-0 md:pl-4">
        {variant === 'cancelled' ? (
          <>
            <Aside label={t('Cancellation Date')}>
              <strong className={asideValue}>{item.cancelDate ? longDateTime(item.cancelDate, language) : '—'}</strong>
            </Aside>
            {productHref && (
              <Link href={productHref} className={cn(outlineButton, 'w-full')}>
                {t('View Product')}
              </Link>
            )}
          </>
        ) : variant === 'closed' || variant === 'reviews' ? (
          <Aside label={pickup ? t('Date Delivered') : t('Date Received')}>
            <strong className={asideValue}>{pickup ? longDate(details.pickup_date, language) || '—' : when ? longDate(when, language) : '—'}</strong>
            {pickup && details.pickup_to && <span className={asideSub}>{details.pickup_to}</span>}
          </Aside>
        ) : pickup ? (
          <>
            {details.pickup_date && (
              <Aside label={t('Pickup Date')}>
                <strong className={asideValue}>{longDate(details.pickup_date, language)}</strong>
                {details.pickup_from && (
                  <span className={asideSub}>
                    {details.pickup_from} – {details.pickup_to}
                  </span>
                )}
              </Aside>
            )}
            {details.receiver && (
              <Aside label={t('Receiver')}>
                <strong className={asideValue}>{details.receiver}</strong>
              </Aside>
            )}
          </>
        ) : (
          <>
            {when && (
              <Aside label={t('Est. Delivery')}>
                <strong className={asideValue}>{longDate(when, language)}</strong>
              </Aside>
            )}
            {address && (
              <Aside label={t('Ship To')}>
                <strong className={asideValue}>{address.full_name}</strong>
                {address.city && (
                  <span className={asideSub}>
                    {address.city}, {stateName(address.state_name)}
                  </span>
                )}
                {address.mobile && <span className={asideSub}>{address.mobile}</span>}
              </Aside>
            )}
            {!when && !address && (
              <Aside label={t('Delivery')} muted>
                <span className={asideSub}>{t('Details not available')}</span>
              </Aside>
            )}
          </>
        )}

        {delivered && variant !== 'cancelled' && (
          <Link href={ROUTES.writeReview(item.product_id)} className={cn(outlineButton, 'h-9 w-full rounded-md text-xs')}>
            {t('Write a Customer Review')}
          </Link>
        )}
      </div>
    </article>
  );
}

/** Subtotal, discount, delivery, tax and total of the order (Angular: .order-card__price-breakdown). */
function PriceBreakdown({ item }: { item: OrderItem }) {
  const { t } = useI18n();
  const totals = item.order_details;
  if (!totals) return null;
  const free = totals.delivery === 'free' || amount(totals.delivery) === 0;
  const row = 'flex items-center justify-between border-b border-[#f3f4f6] px-2.5 py-[5px] last:border-b-0';
  return (
    <div className="mx-4 mt-1 mb-3.5 overflow-hidden rounded-lg border border-[#eef0f2] text-[12.5px] text-[#565959] max-md:mx-3">
      <div className={row}>
        <span>
          {t('Subtotal')} ({totals.items_quantity} {t('items')})
        </span>
        <span>{dollars(totals.sub_total)}</span>
      </div>
      {amount(totals.discounts) > 0 && (
        <div className={cn(row, 'text-[#15803d]')}>
          <span>{t(discountLabel(totals))}</span>
          <span className="font-semibold">− {dollars(totals.discounts)}</span>
        </div>
      )}
      <div className={row}>
        <span>{t('Delivery')}</span>
        {free ? <span className="font-semibold text-[#15803d]">{t('Free')}</span> : <span>{dollars(totals.delivery)}</span>}
      </div>
      {amount(totals.tax_value) > 0 && (
        <div className={row}>
          <span>{t('Tax')}</span>
          <span>+ {dollars(totals.tax_value)}</span>
        </div>
      )}
      <div className={cn(row, 'bg-[#f8f9fb] text-[13.5px] font-bold text-[#0f1111]')}>
        <span>{t('Total')}</span>
        <span>{dollars(totals.estimated_total)}</span>
      </div>
    </div>
  );
}

/** "Deliver to" address or "Self Pickup" date / time / store, with the pickup code (Angular: .fulfil). */
function FulfilmentStrip({ item }: { item: OrderItem }) {
  const { t, language } = useI18n();
  const pickup = isPickup(item);
  const details = pickupOf(item);
  const address = item.address;
  const line = addressLine(address);
  const store = storeInfo(item).address;
  const pickupDate = details.pickup_date ? mediumDate(details.pickup_date, language) : '';
  const pickupTime = details.pickup_from ? `${details.pickup_from} – ${details.pickup_to || ''}` : '';
  const chip =
    'inline-flex h-6 max-w-full items-center gap-[5px] rounded-full border border-[#eceef1] bg-white px-[9px] text-[11.5px] font-medium whitespace-nowrap text-[#3f4447]';

  return (
    <div
      className={cn(
        'flex items-center gap-3.5 border-t border-[#eef0f2] px-[18px] py-3 max-md:flex-wrap max-md:items-start max-md:gap-x-3 max-md:gap-y-2.5 max-md:px-3.5',
        pickup ? 'bg-[#fffaf5]' : 'bg-[#fafbfc]',
      )}
    >
      <span
        className={cn('grid size-[34px] shrink-0 place-items-center rounded-full', pickup ? 'bg-[#fdebd8] text-brand-orange' : 'bg-[#e6eef5] text-[#356186]')}
      >
        {pickup ? <Store className="size-4" aria-hidden /> : <Truck className="size-4" aria-hidden />}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-[5px]">
        <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
          <span className={cn('text-[10.5px] font-bold tracking-[0.6px] uppercase', pickup ? 'text-brand-orange' : 'text-[#356186]')}>
            {pickup ? t('Self Pickup') : t('Deliver to')}
          </span>
          {pickup
            ? details.receiver && <strong className="text-[13.5px] font-semibold text-[#0f1111]">{details.receiver}</strong>
            : address && (
                <>
                  <strong className="text-[13.5px] font-semibold text-[#0f1111]">{address.full_name}</strong>
                  {address.mobile && (
                    <span className="border-l border-[#d5d9d9] pl-2.5 text-xs text-[#6b7280]">
                      {address.calling_code} {address.mobile}
                    </span>
                  )}
                </>
              )}
        </div>
        {pickup ? (
          pickupDate || pickupTime || store ? (
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
              {pickupDate && (
                <span className={chip}>
                  <Calendar className="size-[13px] shrink-0 text-[#9ca3af]" aria-hidden />
                  {pickupDate}
                </span>
              )}
              {pickupTime && (
                <span className={chip}>
                  <Clock className="size-[13px] shrink-0 text-[#9ca3af]" aria-hidden />
                  {pickupTime}
                </span>
              )}
              {store && (
                <span className={cn(chip, 'max-w-[320px] min-w-0')} title={store}>
                  <MapPin className="size-[13px] shrink-0 text-[#9ca3af]" aria-hidden />
                  <span className="truncate">{store}</span>
                </span>
              )}
            </div>
          ) : (
            <p className="text-[12.5px] text-[#9ca3af] italic">{t('Pickup details not available yet')}</p>
          )
        ) : line ? (
          <p title={line} className="truncate text-[12.5px] leading-[1.45] text-[#565959] max-md:line-clamp-2 max-md:whitespace-normal">
            {line}
          </p>
        ) : (
          <p className="text-[12.5px] text-[#9ca3af] italic">{t('Delivery address not available')}</p>
        )}
      </div>
      {pickup && item.status !== 'cancelled' && <PickupOtp otp={pickupOtp(item)} orderNumber={orderNumber(item)} />}
    </div>
  );
}
