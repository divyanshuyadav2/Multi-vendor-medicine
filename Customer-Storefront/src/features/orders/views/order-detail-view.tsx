'use client';

import { useCallback, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Banknote, Check, CreditCard, Download, Home, MapPin, Package, Phone, Repeat, ShoppingBag, Truck, X } from 'lucide-react';
import { LoaderOverlay } from '@/components/ui/loader-overlay';
import { ROUTES } from '@/config/routes';
import { useAddToCart } from '@/features/product/hooks';
import { ItemImage } from '@/features/shopping-lists/components/item-image';
import { StoreMapDrawer } from '@/features/shopping-lists/components/store-map-drawer';
import { useI18n } from '@/i18n/i18n-provider';
import { errorMessage } from '@/lib/api/types';
import { cn } from '@/lib/cn';
import { notify } from '@/lib/notify';
import { useHydrated } from '@/lib/use-hydrated';
import { ordersApi } from '../api';
import { StatusBadge } from '../components/order-card';
import { useOrderDetail } from '../hooks';
import type { OrderItem, PaymentDetail } from '../types';
import { amount, dollars, isPickup, mediumDate, pickupOf, pickupOtp, productImage, stateName, storeInfo, titleCase } from '../utils';

/** /order/order-details?order_id=&item_id= (Angular: SingleOrderDetailComponent). */
export function OrderDetailView({ orderId, itemId }: { orderId: string; itemId: number | null }) {
  const { t, language } = useI18n();
  const hydrated = useHydrated();
  const query = useOrderDetail(orderId);
  const [invoiceLoading, setInvoiceLoading] = useState(false);

  if (!hydrated || query.isPending) {
    return (
      <div className="bs-container flex min-h-[300px] items-center justify-center">
        <span role="status" aria-label={t('Loading...')} className="size-10 animate-spin rounded-full border-[3px] border-[#e6e8eb] border-t-[#356186]" />
      </div>
    );
  }

  const items = query.data?.items ?? [];
  // The item picked in the list (item_id), else the first one.
  const order = items.find((item) => item.id === itemId) ?? items[0];
  if (!order) {
    return (
      <div className="bs-container py-16 text-center">
        <p className="text-body">{query.isError ? errorMessage(query.error) : t('This order could not be found.')}</p>
        <Link href={ROUTES.ordersHistory} className="mt-4 inline-block font-semibold">
          {t('My Orders')}
        </Link>
      </div>
    );
  }

  const downloadInvoice = async () => {
    // Open the tab now: browsers block pop-ups opened after an await.
    const tab = window.open('', '_blank');
    setInvoiceLoading(true);
    try {
      const url = await ordersApi.invoiceUrl(orderId);
      if (!url) throw new Error(t('The invoice is not available yet.'));
      if (tab) tab.location.href = url;
      else window.location.href = url;
    } catch (error) {
      tab?.close();
      void notify.toast(errorMessage(error), 'error');
    } finally {
      setInvoiceLoading(false);
    }
  };

  const pickup = isPickup(order);

  return (
    <div className="bs-container min-h-[70vh] pb-10">
      <nav aria-label={t('Breadcrumb')} className="mt-4 mb-5 flex items-center gap-1.5 text-[13px] text-[#888]">
        <Link href={ROUTES.myAccount} className="text-[#0066c0]">
          {t('My Account')}
        </Link>
        <span className="text-[#bbb]">›</span>
        <Link href={ROUTES.ordersHistory} className="text-[#0066c0]">
          {t('My Orders')}
        </Link>
        <span className="text-[#bbb]">›</span>
        <span aria-current="page">{t('Order Details')}</span>
      </nav>

      <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="mb-1.5 text-[22px] font-bold text-[#0f1111]">{t('Order Details')}</h1>
          <p className="flex flex-wrap items-center gap-2 text-[13px] text-[#555]">
            <span>
              {t('Order #')}
              {order.custom_order_id || orderId}
            </span>
            <span className="text-[#ccc]">·</span>
            <span>{mediumDate(order.orderDate, language)}</span>
          </p>
        </div>
        <button
          type="button"
          onClick={downloadInvoice}
          disabled={invoiceLoading}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border-[1.5px] border-[#356186] bg-white px-[18px] py-[9px] text-[13px] font-semibold whitespace-nowrap text-[#356186] hover:enabled:bg-[#356186] hover:enabled:text-white disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Download className="size-[15px]" aria-hidden />
          {invoiceLoading ? t('Downloading…') : t('Invoice')}
        </button>
      </div>

      <div className="grid items-start gap-5 min-[901px]:grid-cols-[1fr_340px]">
        <div className="flex flex-col gap-4">
          <ItemsCard items={items} />
          {query.data?.payment && <PaymentCard payment={query.data.payment} />}
          <TrackingCard order={order} pickup={pickup} />
        </div>
        <div className="flex flex-col gap-4">
          {pickup ? <PickupCard order={order} /> : <AddressCard order={order} />}
          <RecurringCard order={order} />
          <StoreCard order={order} />
        </div>
      </div>
    </div>
  );
}

function Card({ label, icon, className, children }: { label: string; icon?: ReactNode; className?: string; children: ReactNode }) {
  return (
    <section className={cn('rounded-xl border border-[#e6e8eb] bg-white px-5 py-[18px]', className)}>
      <h2 className="mb-3.5 flex items-center gap-[7px] text-[11.5px] font-bold tracking-[0.04em] text-[#356186] uppercase">
        {icon}
        {label}
      </h2>
      {children}
    </section>
  );
}

const button = 'inline-flex cursor-pointer items-center justify-center rounded-lg px-[18px] py-[9px] text-xs font-bold whitespace-nowrap hover:no-underline';

function ItemsCard({ items }: { items: OrderItem[] }) {
  const { t } = useI18n();
  const router = useRouter();
  const addToCart = useAddToCart();

  /** Reorder: one more to the cart, then the cart (Angular addToCart). */
  const reorder = (item: OrderItem) =>
    addToCart.mutate(
      {
        product_id: item.product_id,
        quantity: 1,
        price: amount(item.product?.price ?? item.price),
        product_variants: 0,
        selected_attribute: [],
        has_any_recurrence: false,
      },
      {
        onSuccess: () => {
          void notify.toast(t('Item successfully added to cart'));
          router.push(ROUTES.viewCart);
        },
        onError: (error) => void notify.toast(errorMessage(error), 'error'),
      },
    );

  return (
    <Card label={`${t('Items')} (${items.length})`} icon={<ShoppingBag className="size-3.5" aria-hidden />}>
      {addToCart.isPending && <LoaderOverlay />}
      <ul>
        {items.map((item) => {
          const href = item.product?.slug ? ROUTES.product(item.product.slug) : null;
          const delivered = item.status === 'delivered';
          return (
            <li key={item.id} className="flex items-start gap-3.5 border-b border-[#f0f0f0] py-3.5 last:border-b-0 max-sm:flex-wrap">
              <ItemImage
                src={productImage(item)}
                alt={item.product?.product_name ?? ''}
                className="size-[72px] rounded-[10px] border-[#e6e8eb] bg-[#f5f7f9] p-1.5"
              />
              <div className="min-w-0 flex-1">
                {href ? (
                  <Link href={href} className="mb-0.5 block text-sm font-bold wrap-anywhere text-[#0f1111] hover:text-[#356186]">
                    {titleCase(item.product?.product_name)}
                  </Link>
                ) : (
                  <p className="mb-0.5 text-sm font-bold text-[#0f1111]">{titleCase(item.product?.product_name)}</p>
                )}
                <p className="mb-1.5 text-xs text-[#356186]">{titleCase(item.product?.store_name)}</p>
                {Boolean(item.attributes?.length) && (
                  <div className="mb-2 flex flex-wrap gap-1.5">
                    {item.attributes!.map((attribute) => (
                      <span
                        key={`${attribute.attribute_name}-${attribute.attribute_value}`}
                        className="rounded-md bg-[#f5f7f9] px-2 py-0.5 text-[11.5px] text-[#555]"
                      >
                        <span className="font-semibold text-[#333]">{attribute.attribute_name}:</span> {attribute.attribute_value}
                      </span>
                    ))}
                  </div>
                )}
                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  <StatusBadge status={item.status} />
                  <span className="text-[13px] font-bold text-[#0f1111]">{dollars(item.product?.price)}</span>
                  <span className="text-xs text-[#888]">× {item.quantity || 1}</span>
                </div>
              </div>
              <div className="flex shrink-0 flex-col gap-1.5">
                {delivered ? (
                  <>
                    <button type="button" onClick={() => reorder(item)} className={cn(button, 'border-0 bg-brand-orange text-white hover:bg-[#d96c00]')}>
                      {t('Reorder')}
                    </button>
                    <Link
                      href={ROUTES.writeReview(item.product_id)}
                      className={cn(button, 'border-[1.5px] border-[#e6e8eb] bg-white text-[11.5px] text-[#555] hover:bg-[#f5f7f9]')}
                    >
                      {t('Review')}
                    </Link>
                  </>
                ) : (
                  href && (
                    <Link href={href} className={cn(button, 'border-[1.5px] border-[#356186] bg-white text-[#356186] hover:bg-[#356186] hover:text-white')}>
                      {t('View')}
                    </Link>
                  )
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

const PAYMENT_STYLE: Record<string, string> = {
  succeeded: 'bg-[#dcfce7] text-[#15803d]',
  pending: 'bg-[#fef9c3] text-[#854d0e]',
  failed: 'bg-[#fee2e2] text-[#dc2626]',
};

function PaymentCard({ payment }: { payment: PaymentDetail }) {
  const { t } = useI18n();
  const card = payment.paymentDetails?.payment_method_details?.card;
  const free = payment.delivery_fee === 'free' || amount(payment.delivery_fee) === 0;
  const row = 'flex items-center justify-between py-1.5 text-[13px]';
  const cash = payment.payment_type === 'cod';
  const totalLabel = cash ? (payment.status === 'succeeded' ? 'Total Paid' : 'Amount to Pay') : 'Total Charged';
  return (
    <Card label={t('Payment Details')} icon={<CreditCard className="size-[13px]" aria-hidden />} className="border-l-4 border-l-[#356186]">
      <div className="mb-3.5 flex flex-wrap items-center gap-2.5">
        {payment.status && (
          <span className={cn('rounded-full px-3 py-[3px] text-[11.5px] font-bold', PAYMENT_STYLE[payment.status] ?? 'bg-[#eef2f6] text-[#356186]')}>
            {t(titleCase(payment.status))}
          </span>
        )}
        {cash && (
          <span className="flex items-center gap-1 rounded-full bg-[#e8f5e9] px-3 py-[3px] text-[11.5px] font-bold text-[#2e7d32]">
            <Banknote className="size-3.5" aria-hidden />
            {t('Cash on Delivery')}
          </span>
        )}
        {payment.transaction_id && (
          <span className="rounded-md bg-[#f5f7f9] px-2 py-[3px] font-mono text-[11px] break-all text-[#888]">{payment.transaction_id}</span>
        )}
      </div>
      <div className="grid items-start gap-5 min-[641px]:grid-cols-[1fr_220px]">
        <dl>
          <div className={row}>
            <dt className="text-[#555]">
              {t('Subtotal')}
              {payment.items_quantity ? (
                <span className="ml-1 text-[11px] text-[#999]">
                  ({payment.items_quantity} {t(payment.items_quantity > 1 ? 'items' : 'item')})
                </span>
              ) : null}
            </dt>
            <dd className="font-semibold text-[#1e1e2f]">{dollars(payment.amount)}</dd>
          </div>
          {amount(payment.discount_price) > 0 && (
            <div className={cn(row, '-mx-2 my-0.5 rounded-md bg-[#f0fff4] px-2')}>
              <dt className="flex items-center gap-1.5 text-[#555]">
                <span className="size-2 rounded-full bg-[#16a34a]" aria-hidden />
                {t('Discount')}
              </dt>
              <dd className="font-semibold text-[#16a34a]">− {dollars(payment.discount_price)}</dd>
            </div>
          )}
          <div className={row}>
            <dt className="text-[#555]">{t('Estimated Tax')}</dt>
            <dd className={cn('font-semibold', amount(payment.estimated_tax) > 0 ? 'text-[#1e1e2f]' : 'text-[#16a34a]')}>
              {amount(payment.estimated_tax) > 0 ? `+ ${dollars(payment.estimated_tax)}` : '₹0.00'}
            </dd>
          </div>
          <div className={row}>
            <dt className="text-[#555]">{t('Delivery')}</dt>
            <dd className={cn('font-semibold', free ? 'text-[#16a34a]' : 'text-[#1e1e2f]')}>{free ? t('Free') : dollars(payment.delivery_fee)}</dd>
          </div>
          <div className="my-1.5 border-t border-dashed border-[#c5d4e0]" />
          <div className={cn(row, 'pt-2.5')}>
            <dt className="text-[13.5px] font-bold text-[#0f1111]">{t(totalLabel)}</dt>
            <dd className="text-lg font-extrabold text-[#356186]">{dollars(payment.total_amount)}</dd>
          </div>
        </dl>
        {card && (
          <div className="mt-1 flex items-center justify-between rounded-[10px] bg-linear-135 from-[#1e3a5f] to-[#356186] px-4 py-3.5 text-white">
            <div className="flex flex-col gap-1">
              <span className="text-[11px] font-extrabold tracking-[0.08em] uppercase opacity-85">{card.brand}</span>
              <span className="font-mono text-[13.5px] tracking-[3px]">•••• •••• •••• {card.last4}</span>
              <span className="text-[11px] opacity-70">
                {t('Expires')} {card.exp_month}/{card.exp_year} · {titleCase(card.funding)}
              </span>
            </div>
            {card.country && <span className="text-xs font-bold opacity-85">{card.country}</span>}
          </div>
        )}
      </div>
    </Card>
  );
}

const DELIVERY_STEPS = ['ordered', 'packed', 'shipped', 'delivered'] as const;

/** Where the order is (Angular's tracking card was an empty placeholder). */
function TrackingCard({ order, pickup }: { order: OrderItem; pickup: boolean }) {
  const { t, language } = useI18n();
  const cancelled = order.status === 'cancelled';
  const steps: { key: string; label: string; date?: string | null }[] = cancelled
    ? [
        { key: 'ordered', label: 'Ordered', date: order.orderDate },
        { key: 'cancelled', label: 'Cancelled', date: order.cancelDate },
      ]
    : DELIVERY_STEPS.map((key) => ({
        key,
        label: key === 'shipped' && pickup ? 'Ready for pickup' : key === 'delivered' && pickup ? 'Picked up' : titleCase(key),
        date: key === 'ordered' ? order.orderDate : key === 'delivered' ? order.delivery_date : null,
      }));
  const reached = cancelled ? steps.length - 1 : Math.max(0, DELIVERY_STEPS.indexOf(order.status as (typeof DELIVERY_STEPS)[number]));

  return (
    <Card label={t('Tracking')} icon={<Truck className="size-3.5" aria-hidden />}>
      <ol className="flex flex-col sm:flex-row">
        {steps.map((step, index) => {
          const done = index <= reached;
          const failed = step.key === 'cancelled';
          return (
            <li key={step.key} className="relative flex flex-1 gap-3 pb-5 last:pb-0 sm:flex-col sm:items-center sm:pb-0 sm:text-center">
              {index < steps.length - 1 && (
                <span
                  aria-hidden
                  className={cn(
                    'absolute top-7 left-[13px] h-[calc(100%-28px)] w-0.5 sm:top-[13px] sm:left-[calc(50%+14px)] sm:h-0.5 sm:w-[calc(100%-28px)]',
                    index < reached ? 'bg-[#15803d]' : 'bg-[#e6e8eb]',
                  )}
                />
              )}
              <span
                className={cn(
                  'relative z-[1] grid size-7 shrink-0 place-items-center rounded-full border-2',
                  failed
                    ? 'border-[#dc2626] bg-[#dc2626] text-white'
                    : done
                      ? 'border-[#15803d] bg-[#15803d] text-white'
                      : 'border-[#d5d9d9] bg-white text-[#9ca3af]',
                )}
              >
                {failed ? (
                  <X className="size-3.5" strokeWidth={3} aria-hidden />
                ) : done ? (
                  <Check className="size-3.5" strokeWidth={3} aria-hidden />
                ) : (
                  <Package className="size-3.5" aria-hidden />
                )}
              </span>
              <span className="sm:mt-2">
                <span className={cn('block text-[13px] font-semibold', done ? 'text-[#0f1111]' : 'text-[#9ca3af]')}>{t(step.label)}</span>
                {done && step.date && <span className="block text-[11.5px] text-[#6b7280]">{mediumDate(step.date, language)}</span>}
              </span>
            </li>
          );
        })}
      </ol>
    </Card>
  );
}

function InfoRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex gap-2.5 text-[13px]">
      <span className="min-w-[72px] shrink-0 font-semibold text-[#555]">{label}</span>
      <span className="min-w-0 wrap-anywhere">{children}</span>
    </div>
  );
}

function PickupCard({ order }: { order: OrderItem }) {
  const { t, language } = useI18n();
  const details = pickupOf(order);
  const otp = pickupOtp(order);
  return (
    <Card label={t('Self Pickup')} icon={<Truck className="size-3.5" aria-hidden />} className="border-l-4 border-l-brand-orange">
      <div className="flex flex-col gap-1.5">
        <InfoRow label={t('Receiver')}>{details.receiver}</InfoRow>
        {details.receiver_email && <InfoRow label={t('Email')}>{details.receiver_email}</InfoRow>}
        {details.identification_no && <InfoRow label={t('ID No')}>{details.identification_no}</InfoRow>}
        {details.phone_number && (
          <InfoRow label={t('Phone')}>
            {details.calling_code} {details.phone_number}
          </InfoRow>
        )}
        {details.pickup_date && <InfoRow label={t('Date')}>{mediumDate(details.pickup_date, language)}</InfoRow>}
        {details.pickup_from && (
          <InfoRow label={t('Time')}>
            {details.pickup_from} – {details.pickup_to}
          </InfoRow>
        )}
      </div>
      {otp && order.status !== 'cancelled' && (
        <div className="mt-4 rounded-[10px] border-[1.5px] border-[#86efac] bg-[#f0fff4] px-4 py-3.5 text-center">
          <p className="mb-1.5 text-[11px] font-bold tracking-[0.06em] text-[#166534] uppercase">{t('Pickup OTP')}</p>
          <p className="mb-1.5 font-mono text-3xl leading-none font-extrabold tracking-[8px] text-[#15803d]">{otp}</p>
          <p className="text-[11.5px] text-[#16a34a]">{t('Show this code when collecting your order')}</p>
        </div>
      )}
    </Card>
  );
}

function AddressCard({ order }: { order: OrderItem }) {
  const { t } = useI18n();
  const address = order.address;
  if (!address) return null;
  return (
    <Card label={t('Delivery Address')} icon={<MapPin className="size-3.5" aria-hidden />} className="border-l-4 border-l-[#356186]">
      <div className="text-[13px] leading-[1.8] text-[#333]">
        <p className="mb-0.5 font-bold text-[#0f1111]">{address.full_name}</p>
        {(address.address_1 || address.address) && <p className="text-[#555]">{[address.address_1, address.address].filter(Boolean).join(', ')}</p>}
        {address.landmark && <p className="text-[#555]">{address.landmark}</p>}
        <p className="text-[#555]">
          {address.city}
          {stateName(address.state_name) && `, ${stateName(address.state_name)}`}
          {address.zip_code && ` ${address.zip_code}`}
        </p>
        {stateName(address.country_name) && <p className="text-[#555]">{stateName(address.country_name)}</p>}
        {address.mobile && (
          <p className="mt-1.5 flex items-center gap-1.5 font-semibold text-[#0f1111]">
            <Phone className="size-[13px] text-[#356186]" aria-hidden />
            {address.mobile}
          </p>
        )}
      </div>
    </Card>
  );
}

function RecurringCard({ order }: { order: OrderItem }) {
  const { t, language } = useI18n();
  const plan = order.recurring_details;
  if (!(order.is_recurring || order.order_is_recurring) || !plan) return null;
  const tile = 'rounded-lg border px-3 py-2.5';
  const tileLabel = 'mb-[3px] text-[10.5px] font-semibold tracking-[0.03em] text-[#888] uppercase';
  return (
    <Card label={t('Recurring Plan')} icon={<Repeat className="size-[13px]" aria-hidden />}>
      <div className="grid gap-2.5 min-[481px]:grid-cols-2">
        <div className={cn(tile, 'border-[#e6e8eb] bg-[#f5f7f9]')}>
          <p className={tileLabel}>{t('Frequency')}</p>
          <p className="text-[13px] font-bold text-[#1e1e2f]">
            {plan.recurrence_title}
            {plan.recurrence_days ? (
              <span className="ml-1 text-[11px] font-normal text-[#999]">
                ({t('every')} {plan.recurrence_days} {t(plan.recurrence_days > 1 ? 'days' : 'day')})
              </span>
            ) : null}
          </p>
        </div>
        {plan.start_date && (
          <div className={cn(tile, 'border-[#e6e8eb] bg-[#f5f7f9]')}>
            <p className={tileLabel}>{t('Start Date')}</p>
            <p className="text-[13px] font-bold text-[#1e1e2f]">{mediumDate(plan.start_date, language)}</p>
          </div>
        )}
        {plan.first_order_value ? (
          <div className={cn(tile, 'border-[#bbf7d0] bg-[#f0fff4]')}>
            <p className={tileLabel}>{t('1st Order')}</p>
            <p className="text-[13px] font-bold text-[#16a34a]">
              {plan.first_order_value}% {t('off')}
            </p>
          </div>
        ) : null}
        {plan.recurring_value ? (
          <div className={cn(tile, 'border-[#bbf7d0] bg-[#f0fff4]')}>
            <p className={tileLabel}>{t('Ongoing')}</p>
            <p className="text-[13px] font-bold text-[#16a34a]">
              {plan.recurring_value}% {t('off')}
            </p>
          </div>
        ) : null}
        <div className={cn(tile, 'border-[#bfdbfe] bg-[#eff6ff]')}>
          <p className={tileLabel}>{t('Current Phase')}</p>
          <p className="text-[13px] font-bold text-[#1d4ed8]">{plan.discount_phase === 'first_order' ? t('1st Order') : t('Recurring')}</p>
        </div>
      </div>
    </Card>
  );
}

function StoreCard({ order }: { order: OrderItem }) {
  const { t } = useI18n();
  const { address, mobile } = storeInfo(order);
  const [mapAddress, setMapAddress] = useState<string | null>(null);
  const closeMap = useCallback(() => setMapAddress(null), []);
  if (!address && !mobile) return null;
  return (
    <Card label={t('Sold By')} icon={<Home className="size-[13px]" aria-hidden />}>
      <div className="flex flex-col gap-1.5">
        <InfoRow label={t('Store')}>{titleCase(order.product?.store_name)}</InfoRow>
        {address && <InfoRow label={t('Address')}>{address}</InfoRow>}
        {mobile && <InfoRow label={t('Phone')}>{mobile}</InfoRow>}
      </div>
      {address && (
        <button
          type="button"
          onClick={() => setMapAddress(address)}
          className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#356186] bg-white px-3.5 py-[7px] text-xs font-semibold text-[#356186] hover:bg-[#356186] hover:text-white"
        >
          {t('See on Map')}
        </button>
      )}
      <StoreMapDrawer address={mapAddress} onClose={closeMap} />
    </Card>
  );
}
