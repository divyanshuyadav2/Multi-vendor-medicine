'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import Image from 'next/image';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { Loader, RotateCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/config/routes';
import { AddressFormDialog } from '@/features/address/components/address-form-dialog';
import { CheckoutAddressList } from '@/features/address/components/checkout-address-list';
import { useAddresses } from '@/features/address/hooks';
import { OrderSummary } from '@/features/cart/components/order-summary';
import { cartKeys, useLineProductDetails, useTheiansBalance } from '@/features/cart/hooks';
import { useTheiansStore } from '@/features/cart/theians-store';
import { withFirstOrderDiscount } from '@/features/cart/utils';
import { useRecurringStore } from '@/features/recurring/store';
import { useT } from '@/i18n/i18n-provider';
import { ApiError, errorMessage } from '@/lib/api/types';
import { cn } from '@/lib/cn';
import { notify } from '@/lib/notify';
import { getStripe } from '@/lib/stripe';
import { CheckoutLines } from '../components/checkout-lines';
import { DeliveryOptions } from '../components/delivery-options';
import { PaymentMethods } from '../components/payment-methods';
import { checkoutKeys, useCheckoutActions, useCheckoutData, usePaymentPreview, useRecurringPayload, useSelfPickup } from '../hooks';
import { DELIVERY_OPTIONS, isSelfPickup, type DeliveryOption } from '../types';

type Section = 'delivery' | 'address' | 'payment';

const isDeliveryOption = (value: string | null): value is DeliveryOption => DELIVERY_OPTIONS.some((option) => option.value === value);

/** Collapsible checkout step (Angular: .chk-accordion). */
function Step({
  number,
  title,
  summary,
  open,
  onToggle,
  children,
}: {
  number: number;
  title: string;
  summary?: string;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  const t = useT();
  return (
    <section className={cn('mb-3 overflow-hidden rounded border bg-white', open ? 'border-[#356186]' : 'border-[#e3e3e3]')}>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className={cn('flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3.5 text-left', open ? 'bg-[#f3f7fa]' : 'bg-[#fafafa]')}
      >
        <span className="flex min-w-0 items-start gap-3">
          <span className="mt-px grid size-6 shrink-0 place-items-center rounded-full bg-[#356186] text-[13px] font-semibold text-white">{number}</span>
          <span className="min-w-0">
            <strong className="block text-[15px] leading-5 text-[#0f1111]">{title}</strong>
            {!open && summary && <span className="mt-1 block max-w-[420px] truncate pb-[15px] text-[13px] leading-[22px] text-[#565959]">{summary}</span>}
          </span>
        </span>
        <span className="shrink-0 text-[13px] font-semibold text-[#0078ff]">{open ? t('Collapse') : t('Edit')}</span>
      </button>
      {open && <div className="px-4 pt-3 pb-4">{children}</div>}
    </section>
  );
}

/** SIGN IN → DELIVERY → ADDRESS → PAYMENT (Angular: .step-box). */
function Stepper({ steps }: { steps: { label: string; active: boolean; done?: boolean }[] }) {
  const t = useT();
  return (
    <div className="mb-[30px] rounded border border-[#e7e7e7] p-[15px] max-sm:mb-5 max-sm:px-2 max-sm:py-3">
      {/* Phones: one evenly spaced row, labels under the numbers, joined by a line. */}
      <ol
        className="flex flex-wrap items-center justify-center gap-y-2.5 max-sm:flex-nowrap max-sm:items-start max-sm:justify-between"
        aria-label={t('Checkout steps')}
      >
        {steps.map((step, i) => (
          <li key={step.label} className="relative flex shrink-0 items-center max-sm:flex-1 max-sm:justify-center">
            {i < steps.length - 1 && (
              <span
                className={cn(
                  'absolute top-[15px] left-1/2 hidden h-[3px] w-full max-sm:block',
                  step.active && steps[i + 1].active ? 'bg-[#69d873]' : 'bg-[#d6d6d6]',
                )}
                aria-hidden
              />
            )}
            <span className="flex items-center gap-1.5 max-sm:relative max-sm:flex-col max-sm:gap-1">
              <span
                className={cn(
                  'grid size-[30px] place-items-center rounded-full text-[13px] font-semibold text-white max-sm:ring-4 max-sm:ring-white',
                  step.active ? 'bg-[#69d873]' : 'bg-[#959595]',
                )}
              >
                {step.done ? <Image src="/images/icons/tick.svg" alt="" width={14} height={14} /> : i + 1}
              </span>
              <span
                className={cn(
                  'text-xs font-bold tracking-[0.5px] max-sm:text-[10.5px] max-sm:tracking-normal',
                  step.active ? 'text-[#69d873]' : 'text-[#959595]',
                )}
              >
                {t(step.label)}
              </span>
            </span>
            {i < steps.length - 1 && (
              <span className={cn('mx-2 h-[5px] w-[60px] rounded-[3px] max-sm:hidden', step.active ? 'bg-[#69d873]' : 'bg-[#959595]')} aria-hidden />
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}

/** /checkout/address and /checkout/payment (Angular: CheckoutComponent, one accordion page). */
export function CheckoutView() {
  const t = useT();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const queryClient = useQueryClient();
  const summaryRef = useRef<HTMLDivElement>(null);
  const productId = params.get('product_id');

  const urlDelivery = params.get('delivery_option');
  const urlAddress = Number(params.get('address_id')) || null;
  const [delivery, setDelivery] = useState<DeliveryOption>(isDeliveryOption(urlDelivery) ? urlDelivery : 'regular_delivery');
  const [chosenAddress, setChosenAddress] = useState<number | null>(urlAddress);
  const [section, setSection] = useState<Section | null>(urlAddress && urlDelivery ? 'payment' : 'delivery');
  const [paymentReady, setPaymentReady] = useState(Boolean(urlAddress && urlDelivery));
  const [addressDialog, setAddressDialog] = useState(false);
  const [placing, setPlacing] = useState(false);

  const checkout = useCheckoutData(productId);
  const { data: addresses = checkout.data?.addresses ?? [] } = useAddresses();
  const pickup = useSelfPickup();
  const [pickupId, setPickupId] = useState<number | null>(null);
  // Angular: on a self-pickup URL the pickup address id comes from `address_id`.
  const urlPickupId = urlDelivery && isSelfPickup(urlDelivery as DeliveryOption) ? urlAddress : null;
  const pickupAddressId = pickupId ?? urlPickupId ?? pickup.data?.address_id ?? null;
  const pickupMode = isSelfPickup(delivery);

  const defaultAddress = addresses.find((a) => Number(a.is_default) === 1) ?? addresses[0];
  const addressId = pickupMode ? pickupAddressId : (chosenAddress ?? defaultAddress?.id ?? null);
  const preview = usePaymentPreview(paymentReady, delivery, addressId, productId);

  const recurring = useRecurringPayload();
  const selections = useRecurringStore((state) => state.selections);
  const clearAllRecurring = useRecurringStore((state) => state.clearAll);
  const setTheians = useTheiansStore((state) => state.setAmount);
  const theians = useTheiansBalance(checkout.data?.theians);
  const { placeOrder } = useCheckoutActions();

  const details = useLineProductDetails((checkout.data?.lines ?? []).map((line) => line.cart_item));
  const lines = (checkout.data?.lines ?? []).map((line) => ({
    ...line.cart_item,
    // Angular (loadProductTaxPercents): seller name from the product details, else the cart's.
    store_name: details.get(Number(line.cart_item.product_id))?.store_name || line.cart_item.store_name || line.cart_item.sold_by,
    has_any_recurrence: Boolean(line.has_any_recurrence || line.cart_item.has_any_recurrence || selections[line.cart_item.product_id]),
  }));
  const baseTotals = (paymentReady && preview.data?.totals) || checkout.data?.totals || {};
  const totals = withFirstOrderDiscount(
    baseTotals,
    lines.map((item) => ({ id: item.id, cart_item: item })),
    selections,
  );

  const selectedAddress = addresses.find((a) => a.id === addressId);
  const deliveryLabel = t(DELIVERY_OPTIONS.find((o) => o.value === delivery)?.name ?? '');

  const resetPayment = () => setPaymentReady(false);
  const proceedToPayment = () => {
    if (pickupMode && !pickupAddressId) {
      setSection('delivery');
      return void notify.warning(t('Please save pickup details first'));
    }
    if (!pickupMode) {
      if (!addresses.length) {
        setSection('address');
        return void notify.warning(t('Please add a delivery address first'));
      }
      if (!selectedAddress) {
        setSection('address');
        return void notify.warning(t('Please select a delivery address'));
      }
    }
    const next = new URLSearchParams(params);
    next.set('address_id', String(addressId));
    next.set('delivery_option', delivery);
    router.replace(`${pathname}?${next}`, { scroll: false });
    // Angular: "Review Payment" reloads the preview and reopens the payment step.
    if (paymentReady) void preview.refetch();
    setPaymentReady(true);
    setSection('payment');
  };

  // Phone sticky bar: the same next step as the Continue button of the open step (no skipping ahead).
  const atPayment = section === 'payment' || (section === null && paymentReady);
  const stickyLabel = atPayment ? 'CONTINUE' : section === 'address' || pickupMode ? 'Continue to Payment' : 'Continue to Address';
  const nextStep = () => {
    if (atPayment) {
      setSection('payment');
      document.getElementById('checkout-payment-step')?.scrollIntoView({ behavior: 'smooth' });
    } else if (section === 'address' || pickupMode) proceedToPayment();
    else setSection('address');
  };

  // Nothing to check out (e.g. Back after an order, or the cart was emptied elsewhere): go to the cart.
  // `placing` stays true after a successful order until the orders page takes over.
  const isEmpty = checkout.isSuccess && !checkout.isPlaceholderData && (checkout.data?.lines.length ?? 0) === 0 && !placing;
  useEffect(() => {
    if (isEmpty) router.replace(ROUTES.viewCart);
  }, [isEmpty, router]);

  const pay = async (paymentMethodId: string, saveCard: boolean) => {
    if (!preview.data || addressId === null) return;
    if (!pickupMode && !addressId) return void notify.warning(t('Please select a delivery address'));
    setPlacing(true);
    const base = {
      address_id: addressId,
      // Angular: the total after the recurring first-order discount (what the shopper sees).
      total_amount: String(
        withFirstOrderDiscount(
          preview.data.totals,
          lines.map((item) => ({ id: item.id, cart_item: item })),
          selections,
        ).estimated_total ?? '',
      ),
      is_self_pickup: (pickupMode ? 1 : 0) as 0 | 1,
      payment_method: paymentMethodId,
      save_card: saveCard,
      ...recurring,
    };
    try {
      let response = await placeOrder.mutateAsync({ ...base, payment_intent_id: '' });
      // 3-D Secure: confirm with the bank, then place the order again with the intent.
      for (let attempt = 0; response.requires_action && attempt < 3; attempt++) {
        if (!response.payment_intent_client_secret) throw new ApiError(t('Payment verification could not be started'));
        const stripe = await getStripe();
        const result = await stripe?.handleCardAction(response.payment_intent_client_secret);
        if (!result || result.error || !result.paymentIntent) throw new ApiError(result?.error?.message || t('Card verification failed'));
        response = await placeOrder.mutateAsync({ ...base, payment_intent_id: result.paymentIntent.id });
      }
      if (response.requires_action) throw new ApiError(t('Card verification failed'));
      clearAllRecurring();
      setTheians(0);
      void queryClient.invalidateQueries({ queryKey: cartKeys.all });
      void notify.toast(response.message || t('Order Placed successfully'), 'success');
      // Replace (not push) so the browser's Back button doesn't return to this finished checkout.
      router.replace(ROUTES.ordersHistory);
      // Drop the old checkout data once we've left, so a later checkout starts fresh.
      window.setTimeout(() => queryClient.removeQueries({ queryKey: checkoutKeys.all }), 1500);
      // Keep the loader up until the orders page replaces this one.
      return;
    } catch (error) {
      void notify.error(
        error instanceof ApiError && error.httpStatus === undefined && !error.message
          ? t('Network error. Please check your connection and try again.')
          : errorMessage(error) || t('Something went wrong while placing your order. Please try again.'),
      );
    }
    setPlacing(false);
  };

  if (checkout.isPending || isEmpty) {
    return (
      <div className="bs-container min-h-screen py-10" aria-hidden>
        <div className="-mx-[15px] flex flex-wrap">
          <div className="w-full space-y-3 px-[15px] lg:w-2/3">
            {[0, 1].map((i) => (
              <div key={i} className="h-40 animate-pulse rounded bg-neutral-100" />
            ))}
          </div>
          <div className="w-full px-[15px] max-lg:mt-3 lg:w-1/3">
            <div className="h-72 animate-pulse rounded bg-neutral-100" />
          </div>
        </div>
      </div>
    );
  }

  if (checkout.isError) {
    return (
      <div className="bs-container min-h-[500px] py-10 text-center">
        <p className="text-body">{errorMessage(checkout.error)}</p>
        <Button variant="navy" className="mt-4" loading={checkout.isFetching} onClick={() => void checkout.refetch()}>
          <RotateCw className="size-4" aria-hidden />
          {t('Try again')}
        </Button>
      </div>
    );
  }

  const steps = [
    { label: 'SIGN IN', active: true, done: true },
    { label: 'DELIVERY', active: section === 'delivery' || section === 'address' || paymentReady },
    ...(pickupMode ? [] : [{ label: 'ADDRESS', active: section === 'address' || paymentReady }]),
    { label: 'PAYMENT', active: section === 'payment' || paymentReady },
  ];
  const toggle = (next: Section) => setSection(section === next ? null : next);

  return (
    <section className="min-h-screen pt-10 pb-24" aria-busy={checkout.isFetching || preview.isFetching}>
      {placing && (
        // Angular: .pay-processing-overlay — full screen, spinner and message.
        <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-white/85" role="alert" aria-live="assertive" aria-busy="true">
          <div className="flex flex-col items-center gap-4 text-base font-medium text-[#153450]">
            <Loader className="size-10 animate-spin text-brand-orange" aria-hidden />
            <p>{t('Processing your order, please wait...')}</p>
          </div>
        </div>
      )}
      <div className="bs-container">
        <h1 className="sr-only">{t('Checkout')}</h1>
        <Stepper steps={steps} />
        <div className="-mx-[15px] flex flex-wrap">
          <div className="w-full px-[15px] lg:w-2/3">
            <Step number={1} title={t('Delivery Options')} summary={deliveryLabel} open={section === 'delivery'} onToggle={() => toggle('delivery')}>
              <DeliveryOptions
                value={delivery}
                onChange={(next) => {
                  setDelivery(next);
                  resetPayment();
                }}
                addressCount={addresses.length}
                pickup={pickup.data ?? null}
                onPickupSaved={(id) => {
                  setPickupId(id);
                  resetPayment();
                }}
                onAddAddress={() => setAddressDialog(true)}
              />
              <div className="mt-4 flex justify-end">
                <button
                  type="button"
                  onClick={() => (pickupMode ? proceedToPayment() : setSection('address'))}
                  className="cursor-pointer rounded-[1.25px] bg-linear-to-t from-brand-orange-dark to-brand-orange-light px-[15px] py-2.5 text-[15px] font-semibold text-white"
                >
                  {pickupMode ? t('Continue to Payment') : t('Continue to Address')}
                </button>
              </div>
            </Step>

            {!pickupMode && (
              <Step
                number={2}
                title={t('Delivery Address')}
                summary={
                  selectedAddress
                    ? `${selectedAddress.full_name ?? ''} — ${selectedAddress.address_1 || selectedAddress.address || ''}, ${selectedAddress.city ?? ''}`
                    : t('Select an address')
                }
                open={section === 'address'}
                onToggle={() => toggle('address')}
              >
                <CheckoutAddressList
                  addresses={addresses}
                  selectedId={addressId}
                  onSelect={(id) => {
                    setChosenAddress(id);
                    resetPayment();
                  }}
                  // Address changes can change delivery fees and taxes.
                  onChange={() => void queryClient.invalidateQueries({ queryKey: checkoutKeys.all })}
                />
                <div className="mt-4 flex justify-end">
                  <button
                    type="button"
                    onClick={proceedToPayment}
                    className="cursor-pointer rounded-[1.25px] bg-linear-to-t from-brand-orange-dark to-brand-orange-light px-[15px] py-2.5 text-[15px] font-semibold text-white"
                  >
                    {t('Continue to Payment')}
                  </button>
                </div>
              </Step>
            )}

            <div id="checkout-payment-step" className="scroll-mt-24" />
            <Step
              number={pickupMode ? 2 : 3}
              title={t('Payment Method')}
              summary={paymentReady ? undefined : pickupMode ? t('Select delivery first') : t('Select delivery and address first')}
              open={section === 'payment'}
              onToggle={() => (paymentReady ? toggle('payment') : proceedToPayment())}
            >
              {preview.isPending ? (
                <p className="py-6 text-center text-sm text-body">{t('Loading...')}</p>
              ) : preview.isError ? (
                <div className="py-6 text-center">
                  <p className="text-sm text-body">{errorMessage(preview.error) || t('Unable to load payment')}</p>
                  <Button variant="navy" className="mt-3" onClick={() => void preview.refetch()}>
                    {t('Try again')}
                  </Button>
                </div>
              ) : (
                <>
                  <h3 className="mb-3 text-base font-semibold">{t('Choose Payment Method')}</h3>
                  <PaymentMethods
                    cards={preview.data.cards}
                    onPay={pay}
                    busy={placing}
                    // A membership renews by card, so the server refuses cash for it.
                    cashOnDelivery={preview.data.cashOnDelivery && Object.keys(selections).length === 0}
                    pickup={pickupMode}
                  />
                </>
              )}
            </Step>

            <CheckoutLines lines={lines} />
          </div>

          <div className="w-full px-[15px] max-lg:mt-4 lg:mt-[15px] lg:w-1/3">
            <OrderSummary
              ref={summaryRef}
              totals={totals}
              theians={theians}
              showTaxPercent
              compact
              productIds={lines.map((item) => Number(item.product_id))}
              stickyLabel={stickyLabel}
              onCheckout={nextStep}
            />
            {/* No button here on desktop: each step on the left has its own Continue button (it duplicated them). */}
          </div>
        </div>
      </div>

      {addressDialog && (
        <AddressFormDialog
          open
          onClose={() => setAddressDialog(false)}
          address={null}
          onSaved={(id) => {
            setAddressDialog(false);
            setChosenAddress(id);
            resetPayment();
          }}
        />
      )}
    </section>
  );
}
