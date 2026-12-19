'use client';

import { useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { CardCvcElement, CardExpiryElement, CardNumberElement, Elements, useElements, useStripe } from '@stripe/react-stripe-js';
import { Banknote, Pencil, Trash2 } from 'lucide-react';
import { Spinner } from '@/components/ui/spinner';
import { env } from '@/config/env';
import { useT } from '@/i18n/i18n-provider';
import { apiMessage } from '@/lib/api/types';
import { cn } from '@/lib/cn';
import { titleCase } from '@/lib/format';
import { notify } from '@/lib/notify';
import { getStripe } from '@/lib/stripe';
import { CardBrand } from '@/features/payment/components/card-brand';
import { forgetDefaultCardId, isFlaggedDefault, readDefaultCardId, storeDefaultCardId } from '@/features/payment/cards';
import { useCheckoutActions } from '../hooks';
import { CASH_ON_DELIVERY, type SavedCard } from '../types';

const COUNTRIES = [
  { code: 'IN', name: 'India' },
  { code: 'US', name: 'United States' },
];

const inputClassName = 'block h-10 w-full rounded-[3px] border border-[#d4d5d9] bg-white px-3 text-sm text-[#282c3f] focus:border-[#535766] focus:outline-none';
const labelClassName = 'mb-1 block text-xs font-medium text-[#535766]';
const primaryButton =
  'w-full cursor-pointer rounded bg-brand-orange p-3 text-[15px] leading-5 font-semibold text-white hover:bg-[#d96a00] disabled:cursor-not-allowed disabled:opacity-60';
/** Angular .pm-radio: 20px ring, orange dot when selected. */
function Radio({ checked }: { checked: boolean }) {
  return (
    <span
      aria-hidden
      className={cn(
        'inline-flex size-5 shrink-0 items-center justify-center rounded-full border-2 bg-white transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand-orange',
        checked ? 'border-brand-orange' : 'border-[#c4c4c4] group-hover:border-[#f5b77a]',
      )}
    >
      <span className={cn('size-2.5 rounded-full bg-brand-orange transition-transform', checked ? 'scale-100' : 'scale-0')} />
    </span>
  );
}
const optionBox = (active: boolean) =>
  cn(
    'group border transition-[border-color,background,box-shadow]',
    active ? 'border-brand-orange bg-[#fffaf4] shadow-[0_0_0_1px_#f07906]' : 'border-[#e0e0e0] bg-white hover:border-[#f5b77a]',
  );
const ADD_CARD_BRANDS: { brand: string; width: number }[] = [
  { brand: 'mastercard', width: 32 },
  { brand: 'jcb', width: 32 },
  { brand: 'amex', width: 32 },
  { brand: 'visa', width: 48 },
  { brand: 'diners', width: 32 },
];
const stripeStyle = {
  style: {
    base: {
      fontSize: '16px',
      color: '#282c3f',
      '::placeholder': { color: '#94969f' },
    },
  },
};

const isDefault = isFlaggedDefault;
const readDefaultId = readDefaultCardId;

interface Billing {
  name: string;
  phone: string;
  country: string;
  line1: string;
  line2: string;
  city: string;
  state: string;
  postal_code: string;
}

const emptyBilling: Billing = {
  name: '',
  phone: '',
  country: 'IN',
  line1: '',
  line2: '',
  city: '',
  state: '',
  postal_code: '',
};

function BillingFields({ value, onChange, nameLabel }: { value: Billing; onChange: (next: Billing) => void; nameLabel: string }) {
  const t = useT();
  const [showLine2, setShowLine2] = useState(Boolean(value.line2));
  const set = (key: keyof Billing) => (event: { target: { value: string } }) => onChange({ ...value, [key]: event.target.value });
  const text = (key: keyof Billing, label: string, props: Record<string, unknown> = {}) => (
    <label className="block">
      <span className={labelClassName}>{label}</span>
      <input value={value[key]} onChange={set(key)} className={inputClassName} {...props} />
    </label>
  );
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <label className="block sm:col-span-2">
        <span className={labelClassName}>{t('Country / Region')}*</span>
        <select value={value.country} onChange={set('country')} className={inputClassName}>
          {COUNTRIES.map((country) => (
            <option key={country.code} value={country.code}>
              {t(country.name)}
            </option>
          ))}
        </select>
      </label>
      <div className="sm:col-span-2">
        {text('name', `${nameLabel}*`, {
          maxLength: 50,
          autoComplete: 'cc-name',
        })}
      </div>
      <div className="sm:col-span-2">
        {text('line1', `${t('Address Line 1')}*`, {
          autoComplete: 'address-line1',
        })}
      </div>
      <div className="sm:col-span-2">
        {showLine2 ? (
          text('line2', t('Address Line 2'), { autoComplete: 'address-line2' })
        ) : (
          <button type="button" onClick={() => setShowLine2(true)} className="cursor-pointer text-sm text-link hover:underline">
            {t('Add Address Line 2')}
          </button>
        )}
      </div>
      {text('city', `${t('City')}*`, { autoComplete: 'address-level2' })}
      {text('state', `${t('State / Region')}*`, {
        autoComplete: 'address-level1',
      })}
      {text('postal_code', `${t('Zip / Postal Code')}*`, {
        autoComplete: 'postal-code',
      })}
      {text('phone', `${t('Mobile Number / Billing Phone Number')}*`, {
        type: 'tel',
        autoComplete: 'tel',
      })}
    </div>
  );
}

const billingComplete = (billing: Billing) =>
  [billing.name, billing.phone, billing.country, billing.line1, billing.city, billing.state, billing.postal_code].every((v) => v.trim());

/** Expiry + billing edit for a saved card (Angular: inline edit form). */
function EditCardForm({ card, onDone }: { card: SavedCard; onDone: () => void }) {
  const t = useT();
  const { updateCard } = useCheckoutActions();
  const details = card.billing_details;
  const [expiry, setExpiry] = useState(
    card.card?.exp_month ? `${String(card.card.exp_month).padStart(2, '0')}/${String(card.card.exp_year ?? '').slice(-2)}` : '',
  );
  const [setDefault, setSetDefault] = useState(isDefault(card));
  const [billing, setBilling] = useState<Billing>({
    name: details?.name ?? '',
    phone: details?.phone ?? '',
    country: details?.address?.country ?? 'IN',
    line1: details?.address?.line1 ?? '',
    line2: details?.address?.line2 ?? '',
    city: details?.address?.city ?? '',
    state: details?.address?.state ?? '',
    postal_code: details?.address?.postal_code ?? '',
  });

  const match = /^(\d{2})\/(\d{2})$/.exec(expiry.trim());
  const month = match ? Number(match[1]) : 0;
  const year = match ? 2000 + Number(match[2]) : 0;
  const now = new Date();
  const expiryValid = month >= 1 && month <= 12 && (year > now.getFullYear() || (year === now.getFullYear() && month >= now.getMonth() + 1));

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!expiryValid) return void notify.error(t('Enter a valid date (MM/YY)'));
    if (!billingComplete(billing)) return void notify.error(t('Please fill in all required fields'));
    updateCard.mutate(
      {
        payment_method_id: card.id,
        exp_month: month,
        exp_year: year,
        name: billing.name,
        phone: billing.phone,
        address: {
          line1: billing.line1,
          line2: billing.line2 || null,
          city: billing.city,
          state: billing.state,
          postal_code: billing.postal_code,
          country: billing.country,
        },
        // Angular: only when the card isn't already the default.
        set_default: setDefault && !isDefault(card),
      },
      {
        onSuccess: () => {
          void notify.toast(t('Card updated successfully'), 'success');
          onDone();
        },
        onError: (error) => void notify.error(apiMessage(error, t('Could not update card'))),
      },
    );
  };

  return (
    <form onSubmit={onSubmit} className="mt-3 space-y-3 rounded border border-[#eaeaec] bg-[#fafafa] p-4">
      <label className="block max-w-40">
        <span className={labelClassName}>{t('Expiration date')} *</span>
        <input value={expiry} onChange={(event) => setExpiry(event.target.value)} placeholder="MM/YY" maxLength={5} className={inputClassName} />
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={setDefault} onChange={(event) => setSetDefault(event.target.checked)} className="accent-brand-orange" />
        {t('Set as default payment method')}
      </label>
      <p className="pt-1 text-sm font-semibold">{t('Billing address')}</p>
      <BillingFields value={billing} onChange={setBilling} nameLabel={t('Full Name (No business or company name)')} />
      <div className="flex gap-3 pt-1">
        <button type="button" onClick={onDone} className="h-10 flex-1 cursor-pointer rounded border border-[#d4d5d9] text-sm font-semibold">
          {t('Cancel')}
        </button>
        <button type="submit" disabled={updateCard.isPending} className={cn(primaryButton, 'h-10 flex-1')}>
          {updateCard.isPending ? t('Saving...') : t('Save and Continue')}
        </button>
      </div>
    </form>
  );
}

export interface PayFunction {
  (paymentMethodId: string, saveCard: boolean): Promise<void>;
}

/** New card form with Stripe Elements; creates a PaymentMethod, then pays with it. */
function NewCardForm({ onPay, busy }: { onPay: PayFunction; busy: boolean }) {
  const t = useT();
  const stripe = useStripe();
  const elements = useElements();
  const [billing, setBilling] = useState<Billing>(emptyBilling);
  const [saveCard, setSaveCard] = useState(true);
  const [cardError, setCardError] = useState<string | null>(null);
  const [working, setWorking] = useState(false);

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!stripe || !elements) return;
    const card = elements.getElement(CardNumberElement);
    if (!card) return;
    if (!billing.name.trim()) return void notify.error(t('Name on card is required'));
    if (!billingComplete(billing)) return void notify.error(t('Please fill in all required billing address fields'));
    setWorking(true);
    try {
      const { paymentMethod, error } = await stripe.createPaymentMethod({
        type: 'card',
        card,
        billing_details: {
          name: billing.name,
          phone: billing.phone,
          address: {
            line1: billing.line1,
            line2: billing.line2 || undefined,
            city: billing.city,
            state: billing.state,
            postal_code: billing.postal_code,
            country: billing.country,
          },
        },
      });
      if (error || !paymentMethod) {
        setCardError(error?.message ?? t('Please complete your card details'));
        return;
      }
      await onPay(paymentMethod.id, saveCard);
    } finally {
      setWorking(false);
    }
  };

  const element = (label: string, child: ReactNode) => (
    <label className="block">
      <span className={labelClassName}>{label}</span>
      <span className="block rounded-[3px] border border-[#d4d5d9] bg-white px-3 py-2.5">{child}</span>
    </label>
  );

  return (
    <form onSubmit={(event) => void onSubmit(event)} className="mt-3 space-y-3 rounded border border-[#eaeaec] p-4">
      {element(
        t('Card Number'),
        <CardNumberElement
          options={{
            ...stripeStyle,
            showIcon: true,
            placeholder: t('Card Number'),
          }}
          onChange={(e) => setCardError(e.error?.message ?? null)}
        />,
      )}
      <div className="grid grid-cols-2 gap-3">
        {element(t('Expiry'), <CardExpiryElement options={stripeStyle} onChange={(e) => setCardError(e.error?.message ?? null)} />)}
        {element('CVC', <CardCvcElement options={stripeStyle} onChange={(e) => setCardError(e.error?.message ?? null)} />)}
      </div>
      {cardError && (
        <p role="alert" className="text-sm text-danger">
          {cardError}
        </p>
      )}
      <p className="pt-1 text-sm font-semibold">{t('Billing address')}</p>
      <BillingFields value={billing} onChange={setBilling} nameLabel={t('Name on card')} />
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={saveCard} onChange={(event) => setSaveCard(event.target.checked)} className="accent-brand-orange" />
        {t('Save this card for faster payments')}
      </label>
      <button type="submit" disabled={!stripe || working || busy} className={primaryButton}>
        {working || busy ? <Spinner className="mx-auto size-5" /> : t('PAY NOW')}
      </button>
    </form>
  );
}

interface PaymentMethodsProps {
  cards: SavedCard[];
  onPay: PayFunction;
  busy: boolean;
  /** Offer cash on delivery (the server allows it and nothing in the order needs a card). */
  cashOnDelivery: boolean;
  /** A self pickup order: the cash is paid at the store. */
  pickup: boolean;
}

/**
 * Saved cards, cash on delivery and a new card (Angular: PaymentMethodListComponent). `onPay`
 * places the order; this component only chooses the PaymentMethod (`cod` for cash).
 */
function PaymentMethodsInner({ cards, onPay, busy, cashOnDelivery, pickup, cardsOn }: PaymentMethodsProps & { cardsOn: boolean }) {
  const t = useT();
  const { makeDefaultCard, removeCard } = useCheckoutActions();
  const sorted = useMemo(() => {
    const localDefault = readDefaultId();
    const defaultId = cards.find(isDefault)?.id ?? (cards.some((c) => c.id === localDefault) ? localDefault : null);
    return [...cards].map((card) => ({ card, isDefault: card.id === defaultId })).sort((a, b) => Number(b.isDefault) - Number(a.isDefault));
  }, [cards]);
  const [chosen, setSelected] = useState<string | 'new' | null>(sorted[0]?.card.id ?? (cashOnDelivery ? CASH_ON_DELIVERY : 'new'));
  // Cash can stop being offered (a membership was added): fall back to a card.
  const selected = chosen === CASH_ON_DELIVERY && !cashOnDelivery ? (sorted[0]?.card.id ?? 'new') : chosen;
  const [editing, setEditing] = useState<string | null>(null);
  const [confirmRemove, setConfirmRemove] = useState<string | null>(null);

  return (
    <div className="relative">
      {/* Angular .pm-wrapper */}
      <div className="rounded border border-[#e0e0e0] bg-white px-6 py-5 max-sm:px-3.5">
        {sorted.length > 0 && (
          <section aria-label={t('Saved cards')} className="mb-6">
            <h3 className="mb-3 text-[15px] font-medium text-[#333]">{t('Saved cards')}</h3>
            <ul className="space-y-2.5">
              {sorted.map(({ card, isDefault: defaultCard }) => {
                const active = selected === card.id;
                return (
                  <li key={card.id} className={cn('rounded-lg px-3.5 py-3', optionBox(active))}>
                    <div className="flex items-center gap-3">
                      <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3">
                        <input
                          type="radio"
                          name="payment-card"
                          checked={active}
                          onChange={() => setSelected(card.id)}
                          aria-label={`${titleCase(card.card?.brand)} **** ${card.card?.last4}`}
                          className="peer sr-only"
                        />
                        <Radio checked={active} />
                        <span className="w-[38px] shrink-0">
                          <CardBrand brand={card.card?.brand} width={38} height={24} className="block" />
                        </span>
                        <span className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
                          <span className="text-sm font-semibold">{titleCase(card.card?.brand)}</span>
                          {defaultCard && (
                            <span className="rounded-full bg-[#fff3e0] px-2 py-0.5 text-[11px] font-semibold text-brand-orange">{t('Default')}</span>
                          )}
                          <span className="w-full text-[13px] text-[#555]">
                            **** {card.card?.last4} {t('Exp.')} {card.card?.exp_month}/{card.card?.exp_year}
                          </span>
                        </span>
                      </label>
                      {active && (
                        <span className="ml-auto flex gap-2">
                          <button
                            type="button"
                            onClick={() => setEditing(editing === card.id ? null : card.id)}
                            aria-label={t('Edit card')}
                            title={t('Edit card')}
                            className="cursor-pointer rounded border border-[#ccc] px-2 py-1 text-[13px] text-[#666] hover:bg-[#f5f5f5]"
                          >
                            <Pencil className="size-3.5" aria-hidden />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmRemove(card.id)}
                            aria-label={t('Remove card')}
                            title={t('Remove card')}
                            className="cursor-pointer rounded border border-[#ccc] px-2 py-1 text-[13px] text-[#e53935] hover:bg-[#fff5f5]"
                          >
                            <Trash2 className="size-3.5" aria-hidden />
                          </button>
                        </span>
                      )}
                    </div>
                    {!defaultCard && (
                      <button
                        type="button"
                        disabled={makeDefaultCard.isPending}
                        onClick={() =>
                          makeDefaultCard.mutate(card.id, {
                            onSuccess: () => {
                              storeDefaultCardId(card.id);
                              void notify.toast(t('Default payment method updated'), 'success');
                            },
                            onError: (error) => void notify.error(apiMessage(error, t('Could not set default card'))),
                          })
                        }
                        className="mt-0.5 ml-[82px] cursor-pointer text-xs text-[#4a90d9] hover:underline disabled:cursor-default"
                      >
                        {makeDefaultCard.isPending && makeDefaultCard.variables === card.id ? t('Saving...') : t('Set as default')}
                      </button>
                    )}
                    {confirmRemove === card.id && (
                      <div className="mt-3 rounded border border-[#f5c2c7] bg-[#fff5f5] p-3 text-sm" role="alertdialog">
                        <p>
                          {t('Remove this card ending in')} {card.card?.last4}?
                          {defaultCard && <span className="block text-xs text-body">{t('It is your default payment method.')}</span>}
                        </p>
                        <div className="mt-2 flex gap-2">
                          <button
                            type="button"
                            onClick={() => setConfirmRemove(null)}
                            className="h-8 cursor-pointer rounded border border-[#d4d5d9] px-3 text-xs font-semibold"
                          >
                            {t('Cancel')}
                          </button>
                          <button
                            type="button"
                            disabled={removeCard.isPending}
                            onClick={() =>
                              removeCard.mutate(card.id, {
                                onSuccess: () => {
                                  forgetDefaultCardId(card.id);
                                  setConfirmRemove(null);
                                  setSelected(sorted.find((c) => c.card.id !== card.id)?.card.id ?? 'new');
                                  void notify.toast(t('Card removed successfully'), 'success');
                                },
                                onError: (error) => void notify.error(apiMessage(error, t('Could not remove card'))),
                              })
                            }
                            className="h-8 cursor-pointer rounded bg-danger px-3 text-xs font-semibold text-white disabled:opacity-60"
                          >
                            {removeCard.isPending ? t('Removing...') : t('Remove')}
                          </button>
                        </div>
                      </div>
                    )}
                    {editing === card.id && <EditCardForm card={card} onDone={() => setEditing(null)} />}
                  </li>
                );
              })}
            </ul>
            {selected && selected !== 'new' && selected !== CASH_ON_DELIVERY && !editing && (
              <button type="button" disabled={busy} onClick={() => void onPay(selected, false)} className={cn(primaryButton, 'mt-3.5')}>
                {t('Order & Pay')}
              </button>
            )}
          </section>
        )}

        {cashOnDelivery && (
          <section aria-label={t('Cash on Delivery')} className={cn(cardsOn && 'mb-6')}>
            <h3 className="mb-3 text-[15px] font-medium text-[#333]">{t('Pay on delivery')}</h3>
            <label className={cn('flex cursor-pointer items-center gap-3 rounded-md px-4 py-3.5', optionBox(selected === CASH_ON_DELIVERY))}>
              <input
                type="radio"
                name="payment-card"
                checked={selected === CASH_ON_DELIVERY}
                onChange={() => setSelected(CASH_ON_DELIVERY)}
                className="peer sr-only"
              />
              <Radio checked={selected === CASH_ON_DELIVERY} />
              <Banknote className="size-6 shrink-0 text-[#2e7d32]" aria-hidden />
              <span className="flex flex-col gap-0.5">
                <span className="text-sm font-medium text-[#333]">{t('Cash on Delivery')}</span>
                <span className="text-[13px] text-[#555]">
                  {pickup ? t('Pay in cash when you collect your order at the store.') : t('Pay in cash when your order is delivered.')}
                </span>
              </span>
            </label>
            {selected === CASH_ON_DELIVERY && (
              <button type="button" disabled={busy} onClick={() => void onPay(CASH_ON_DELIVERY, false)} className={cn(primaryButton, 'mt-3.5')}>
                {busy ? <Spinner className="mx-auto size-5" /> : t('PLACE ORDER')}
              </button>
            )}
          </section>
        )}

        {cardsOn && (
          <section aria-label={t('Add a payment method')} className="mt-1">
            <h3 className="mb-3 text-[15px] font-medium text-[#333]">{t('Add a payment method')}</h3>
            <label className={cn('flex cursor-pointer items-center gap-3 rounded-md px-4 py-3.5', optionBox(selected === 'new'))}>
              <input type="radio" name="payment-card" checked={selected === 'new'} onChange={() => setSelected('new')} className="peer sr-only" />
              <Radio checked={selected === 'new'} />
              <span className="flex flex-col gap-2">
                <span className="text-sm font-medium text-[#333]">{t('Add a Credit / Debit Card')}</span>
                <span className="flex flex-wrap items-center gap-1">
                  {ADD_CARD_BRANDS.map(({ brand, width }) => (
                    <CardBrand key={brand} brand={brand} width={width} height={24} className="rounded border border-[#e0e0e0] bg-white p-0.5" />
                  ))}
                </span>
              </span>
            </label>
            {selected === 'new' && <NewCardForm onPay={onPay} busy={busy} />}
          </section>
        )}
      </div>
    </div>
  );
}

export function PaymentMethods(props: PaymentMethodsProps) {
  const t = useT();
  const cardsOn = Boolean(env.stripePublishableKey);
  const stripePromise = useMemo(() => (cardsOn ? getStripe() : null), [cardsOn]);
  if (!cardsOn && !props.cashOnDelivery) {
    return <p className="text-sm text-body">{t('Card payment is not configured.')}</p>;
  }
  // Without a Stripe key only cash is offered (saved cards could not be charged).
  const inner = <PaymentMethodsInner {...props} cards={cardsOn ? props.cards : []} cardsOn={cardsOn} />;
  return cardsOn ? <Elements stripe={stripePromise}>{inner}</Elements> : inner;
}
