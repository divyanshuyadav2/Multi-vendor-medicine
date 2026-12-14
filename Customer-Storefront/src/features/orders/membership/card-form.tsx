'use client';

import { useEffect, useState, type RefObject } from 'react';
import { CardCvcElement, CardExpiryElement, CardNumberElement, Elements, useElements, useStripe } from '@stripe/react-stripe-js';
import type { StripeElementChangeEvent } from '@stripe/stripe-js';
import { useQueryClient } from '@tanstack/react-query';
import { paymentApi } from '@/features/payment/api';
import { paymentKeys } from '@/features/payment/hooks';
import type { SavedCard } from '@/features/payment/types';
import { useI18n } from '@/i18n/i18n-provider';
import { errorMessage } from '@/lib/api/types';
import { cn } from '@/lib/cn';
import { notify } from '@/lib/notify';
import { getStripe } from '@/lib/stripe';
import { membershipApi } from './api';

/** Stripe needs ISO country codes (Angular cardCountries). */
const COUNTRIES = [
  { code: 'PA', name: 'Panama' },
  { code: 'US', name: 'United States' },
];

const stripeStyle = { style: { base: { fontSize: '16px', color: '#1e1e2f', '::placeholder': { color: '#9ca3af' } } } };

interface Billing {
  name: string;
  exp: string;
  country: string;
  line1: string;
  line2: string;
  city: string;
  state: string;
  postal_code: string;
  phone: string;
}

function initialBilling(card: SavedCard | null): Billing {
  const details = card?.billing_details ?? {};
  const address = details.address ?? {};
  const country = String(address.country ?? '').toLowerCase();
  return {
    name: details.name ?? '',
    exp: card?.card?.exp_month ? `${String(card.card.exp_month).padStart(2, '0')}/${String(card.card.exp_year ?? '').slice(-2)}` : '',
    country: COUNTRIES.find((c) => c.code.toLowerCase() === country || c.name.toLowerCase() === country)?.code ?? 'PA',
    line1: address.line1 ?? '',
    line2: address.line2 ?? '',
    city: address.city ?? '',
    state: address.state ?? '',
    postal_code: address.postal_code ?? '',
    phone: details.phone ?? '',
  };
}

/** MM/YY, not in the past. */
function validExpiry(value: string) {
  const match = /^(0[1-9]|1[0-2])\/(\d{2})$/.exec(value.trim());
  if (!match) return false;
  const month = Number(match[1]);
  const year = 2000 + Number(match[2]);
  const now = new Date();
  return year > now.getFullYear() || (year === now.getFullYear() && month >= now.getMonth() + 1);
}

export interface CardFormProps {
  mode: 'add' | 'edit';
  card: SavedCard | null;
  /** The footer's "Save Card" / "Update Card" calls this. */
  submitRef: RefObject<(() => Promise<void>) | null>;
  onSavingChange: (saving: boolean) => void;
  /** Saved: the card to select. */
  onDone: (paymentMethodId: string | null) => void;
}

/** "Add New Card" / "Edit Card" inside Edit Subscription (Angular: .card-form-box). */
export function CardForm(props: CardFormProps) {
  return (
    <Elements stripe={getStripe()}>
      <CardFormBody {...props} />
    </Elements>
  );
}

function CardFormBody({ mode, card, submitRef, onSavingChange, onDone }: CardFormProps) {
  const { t } = useI18n();
  const stripe = useStripe();
  const elements = useElements();
  const queryClient = useQueryClient();
  const [billing, setBilling] = useState<Billing>(() => initialBilling(mode === 'edit' ? card : null));
  const [touched, setTouched] = useState(false);
  const [replaceNumber, setReplaceNumber] = useState(false);
  const [clientSecret, setClientSecret] = useState('');
  const [cardErrors, setCardErrors] = useState<{ number?: string; expiry?: string }>({});
  const [complete, setComplete] = useState<Record<string, boolean>>({});
  const needsStripe = mode === 'add' || replaceNumber;

  // A new card number needs a SetupIntent (Angular fetchSetupIntentAndMount).
  useEffect(() => {
    if (!needsStripe || clientSecret) return;
    let cancelled = false;
    paymentApi.setupIntent().then(
      (secret) => !cancelled && setClientSecret(secret),
      (error) => {
        if (cancelled) return;
        void notify.toast(errorMessage(error) || t('Unable to start card setup'), 'error');
        onDone(null);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [needsStripe, clientSecret, onDone, t]);

  const errors: Partial<Record<keyof Billing, string>> = {
    name: billing.name.trim() ? undefined : t('Name is required'),
    exp: mode === 'edit' && !replaceNumber && !validExpiry(billing.exp) ? t('Enter a valid date (MM/YY)') : undefined,
    line1: billing.line1.trim() ? undefined : t('Address is required'),
    city: billing.city.trim() ? undefined : t('Required'),
    state: billing.state.trim() ? undefined : t('Required'),
    postal_code: billing.postal_code.trim() ? undefined : t('Required'),
    phone: billing.phone.trim() ? undefined : t('Phone is required'),
  };
  const invalid = Object.values(errors).some(Boolean);
  const show = (key: keyof Billing) => (touched ? errors[key] : undefined);

  const billingDetails = () => ({
    name: billing.name.trim(),
    phone: billing.phone.trim(),
    address: {
      line1: billing.line1.trim(),
      line2: billing.line2.trim() || null,
      city: billing.city.trim(),
      state: billing.state.trim(),
      postal_code: billing.postal_code.trim(),
      country: billing.country,
    },
  });

  const submit = async () => {
    setTouched(true);
    // Edit without a new number: only the expiry and billing details change.
    if (mode === 'edit' && !replaceNumber) {
      if (!card) return;
      if (invalid) return void notify.toast(t('Please fill in all required fields'), 'error');
      const [mm, yy] = billing.exp.trim().split('/');
      onSavingChange(true);
      try {
        const response = await membershipApi.updateCard({
          payment_method_id: card.id,
          exp_month: Number(mm),
          exp_year: 2000 + Number(yy),
          ...billingDetails(),
        });
        await queryClient.invalidateQueries({ queryKey: paymentKeys.all });
        void notify.toast(response.message || t('Card updated successfully'));
        onDone(card.id);
      } catch (error) {
        void notify.toast(errorMessage(error) || t('Could not update card'), 'error');
      } finally {
        onSavingChange(false);
      }
      return;
    }
    const number = elements?.getElement(CardNumberElement);
    const ready = complete.number && complete.expiry && complete.cvc;
    if (invalid || !ready || !clientSecret || !stripe || !number) return void notify.toast(t('Please complete card details'), 'error');
    onSavingChange(true);
    try {
      const details = billingDetails();
      const result = await stripe.confirmCardSetup(clientSecret, {
        payment_method: { card: number, billing_details: { ...details, address: { ...details.address, line2: details.address.line2 || undefined } } },
      });
      if (result.error) return void notify.toast(result.error.message || t('Card setup failed'), 'error');
      const method = result.setupIntent?.payment_method;
      await queryClient.invalidateQueries({ queryKey: paymentKeys.all });
      void notify.toast(mode === 'edit' ? t('Card number updated') : t('Card added successfully'));
      onDone(typeof method === 'string' ? method : (method?.id ?? null));
    } catch (error) {
      void notify.toast(errorMessage(error) || t('Unable to save card'), 'error');
    } finally {
      onSavingChange(false);
    }
  };

  // The footer's Save button runs the latest submit.
  useEffect(() => {
    submitRef.current = submit;
  });

  const onStripeChange = (key: 'number' | 'expiry' | 'cvc') => (event: StripeElementChangeEvent) => {
    setComplete((prev) => ({ ...prev, [key]: event.complete }));
    if (key !== 'cvc') setCardErrors((prev) => ({ ...prev, [key]: event.error?.message }));
  };

  const input =
    'min-h-[42px] w-full rounded-lg border-[1.5px] border-[#e6e8eb] bg-white px-3 py-2.5 text-[13px] focus:border-[#356186] focus:outline-none disabled:bg-[#f5f7f9]';
  const field = (key: keyof Billing, label: string, required = true) => (
    <div className="mb-3 flex flex-col gap-1.5">
      <label htmlFor={`card-${key}`} className="text-[11.5px] font-semibold text-[#555]">
        {label}
        {required && ' *'}
      </label>
      <input
        id={`card-${key}`}
        type="text"
        value={billing[key]}
        onChange={(event) => setBilling({ ...billing, [key]: event.target.value })}
        aria-invalid={show(key) ? true : undefined}
        className={input}
      />
      {show(key) && <span className="text-[11px] text-[#dc2626]">{show(key)}</span>}
    </div>
  );
  const changeButton = 'cursor-pointer border-0 bg-transparent p-0 text-[11.5px] font-semibold text-[#356186] underline';

  return (
    <div className="mb-3.5 rounded-xl border-[1.5px] border-[#e6e8eb] bg-[#fafbfd] px-4 py-3.5">
      <p className="mb-3 text-[13px] font-bold text-ink">{mode === 'edit' ? t('Edit Card') : t('Add New Card')}</p>
      {field('name', t('Name on card'))}

      {mode === 'edit' && !replaceNumber ? (
        <div className="grid gap-x-3 sm:grid-cols-2">
          <div className="mb-3 flex flex-col gap-1.5">
            <span className="flex items-center justify-between gap-2 text-[11.5px] font-semibold text-[#555]">
              {t('Card number')}
              <button type="button" onClick={() => setReplaceNumber(true)} className={changeButton}>
                {t('Change')}
              </button>
            </span>
            <input type="text" disabled value={`•••• ${card?.card?.last4 ?? ''}`} aria-label={t('Card number')} className={input} />
          </div>
          <div className="mb-3 flex flex-col gap-1.5">
            <label htmlFor="card-exp" className="text-[11.5px] font-semibold text-[#555]">
              {t('Expiry')} *
            </label>
            <input
              id="card-exp"
              type="text"
              value={billing.exp}
              maxLength={5}
              placeholder="MM/YY"
              onChange={(event) => setBilling({ ...billing, exp: event.target.value })}
              aria-invalid={show('exp') ? true : undefined}
              className={input}
            />
            {show('exp') && <span className="text-[11px] text-[#dc2626]">{show('exp')}</span>}
          </div>
        </div>
      ) : (
        <>
          <div className="mb-3 flex flex-col gap-1.5">
            <span className="flex items-center justify-between gap-2 text-[11.5px] font-semibold text-[#555]">
              {replaceNumber ? t('New card number') : t('Card number')} *
              {replaceNumber && (
                <button type="button" onClick={() => setReplaceNumber(false)} className={changeButton}>
                  {t('Keep current card')}
                </button>
              )}
            </span>
            <div className={cn(input, 'py-3')}>
              <CardNumberElement options={{ ...stripeStyle, showIcon: true }} onChange={onStripeChange('number')} />
            </div>
            {cardErrors.number && <span className="text-[11px] text-[#dc2626]">{cardErrors.number}</span>}
          </div>
          <div className="grid gap-x-3 sm:grid-cols-2">
            <div className="mb-3 flex flex-col gap-1.5">
              <span className="text-[11.5px] font-semibold text-[#555]">{t('Expiry')} *</span>
              <div className={cn(input, 'py-3')}>
                <CardExpiryElement options={stripeStyle} onChange={onStripeChange('expiry')} />
              </div>
              {cardErrors.expiry && <span className="text-[11px] text-[#dc2626]">{cardErrors.expiry}</span>}
            </div>
            <div className="mb-3 flex flex-col gap-1.5">
              <span className="text-[11.5px] font-semibold text-[#555]">{t('CVC')} *</span>
              <div className={cn(input, 'py-3')}>
                <CardCvcElement options={stripeStyle} onChange={onStripeChange('cvc')} />
              </div>
            </div>
          </div>
        </>
      )}

      <div className="mt-1.5 border-t border-[#e6e8eb] pt-3">
        <h4 className="mb-2.5 text-[13px] font-bold text-[#333]">{t('Billing address')}</h4>
        <div className="mb-3 flex flex-col gap-1.5">
          <label htmlFor="card-country" className="text-[11.5px] font-semibold text-[#555]">
            {t('Country / Region')} *
          </label>
          <select id="card-country" value={billing.country} onChange={(event) => setBilling({ ...billing, country: event.target.value })} className={input}>
            {COUNTRIES.map((country) => (
              <option key={country.code} value={country.code}>
                {country.name}
              </option>
            ))}
          </select>
        </div>
        {field('line1', t('Address Line 1'))}
        {field('line2', t('Address Line 2'), false)}
        <div className="grid gap-x-3 sm:grid-cols-3">
          {field('city', t('City'))}
          {field('state', t('State / Region'))}
          {field('postal_code', t('Zip / Postal Code'))}
        </div>
        {field('phone', t('Billing Phone Number'))}
      </div>
    </div>
  );
}
