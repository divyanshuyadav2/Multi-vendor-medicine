'use client';

import { useState, type FormEvent, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { CardCvcElement, CardExpiryElement, CardNumberElement, Elements, useElements, useStripe } from '@stripe/react-stripe-js';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { PhoneInput } from '@/components/form/phone-input';
import { FieldError } from '@/components/ui/form-field';
import { Spinner } from '@/components/ui/spinner';
import { env } from '@/config/env';
import { ROUTES } from '@/config/routes';
import { CALLING_CODES, DEFAULT_DIAL_CODE } from '@/data/calling-codes';
import { phoneRule } from '@/features/address/utils';
import { paymentApi } from '@/features/payment/api';
import { paymentKeys } from '@/features/payment/hooks';
import { useT } from '@/i18n/i18n-provider';
import { errorMessage } from '@/lib/api/types';
import { cn } from '@/lib/cn';
import { notify } from '@/lib/notify';
import { getStripe } from '@/lib/stripe';
import { accountInputClassName, smallButtonClassName } from '../components/change-password-card';
import { AccountCard } from '../components/profile-parts';

const stripeStyle = { style: { base: { fontSize: '16px', color: '#495057', '::placeholder': { color: '#6c757d' } } } };
const elementBox = 'block rounded-[3px] border border-[#ced4da] bg-white px-3 py-[9px]';
const inputClassName = cn(accountInputClassName, 'p-3 text-base');
const cardLabel = 'mb-2 block text-[13px] font-bold tracking-[0.5px] uppercase';
const sectionTitle = 'mb-[15px] border-b border-[#e2e2e2] pb-2.5 text-base font-medium';
/** Countries for the billing address (ISO codes Stripe expects). */
const COUNTRIES = CALLING_CODES.filter((country, index, all) => all.findIndex((other) => other.code === country.code) === index).sort((a, b) =>
  a.name.localeCompare(b.name),
);

interface Billing {
  name: string;
  line1: string;
  line2: string;
  city: string;
  state: string;
  country: string;
  postal_code: string;
  phone: string;
}

const EMPTY: Billing = { name: '', line1: '', line2: '', city: '', state: '', country: '', postal_code: '', phone: '' };

function validate(billing: Billing, dialCode: string, accepted: boolean) {
  const rule = phoneRule(dialCode);
  const required = 'This field is required';
  return {
    name: billing.name.trim() ? undefined : 'Cardholder name is required',
    line1: billing.line1.trim() ? undefined : required,
    city: billing.city.trim() ? undefined : required,
    state: billing.state.trim() ? undefined : 'State / Province / Region is required',
    country: billing.country ? undefined : 'Country is required',
    postal_code: !billing.postal_code.trim()
      ? 'Zip code is required'
      : /^[0-9]*$/.test(billing.postal_code.trim())
        ? undefined
        : 'Please enter a valid zip code',
    phone: !billing.phone
      ? 'Please enter Phone Number'
      : billing.phone.length < rule.min || billing.phone.length > rule.max
        ? rule.min === 8 && rule.max === 8
          ? 'Panama phone number must be exactly 8 digits'
          : 'Please enter a valid Phone Number'
        : undefined,
    terms: accepted ? undefined : 'Please accept the terms of use to continue',
  };
}

function AddCardForm({ clientSecret }: { clientSecret: string }) {
  const t = useT();
  const router = useRouter();
  const queryClient = useQueryClient();
  const stripe = useStripe();
  const elements = useElements();
  const [billing, setBilling] = useState<Billing>(EMPTY);
  const [dialCode, setDialCode] = useState(DEFAULT_DIAL_CODE);
  const [accepted, setAccepted] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [cardErrors, setCardErrors] = useState<Record<string, string | undefined>>({});
  const [working, setWorking] = useState(false);
  const errors = validate(billing, dialCode, accepted);
  const show = (key: keyof typeof errors) => (submitted && errors[key] ? t(errors[key]) : undefined);
  const set = (key: keyof Billing) => (event: { target: { value: string } }) => setBilling({ ...billing, [key]: event.target.value });

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitted(true);
    if (!stripe || !elements) return;
    const card = elements.getElement(CardNumberElement);
    if (!card || Object.values(cardErrors).some(Boolean) || Object.values(errors).some(Boolean)) return;
    setWorking(true);
    try {
      const result = await stripe.confirmCardSetup(clientSecret, {
        payment_method: {
          card,
          billing_details: {
            name: billing.name.trim(),
            phone: dialCode + billing.phone,
            address: {
              line1: billing.line1.trim(),
              line2: billing.line2.trim() || undefined,
              city: billing.city.trim(),
              state: billing.state.trim(),
              country: billing.country,
              postal_code: billing.postal_code.trim(),
            },
          },
        },
      });
      if (result.error) {
        void notify.toast(result.error.message ?? t('Card verification failed'), 'error');
        return;
      }
      await queryClient.invalidateQueries({ queryKey: paymentKeys.all });
      void notify.toast(t('Card added successfully'), 'success');
      router.push(ROUTES.paymentMethods);
    } finally {
      setWorking(false);
    }
  };

  const onCardChange = (key: string) => (event: { error?: { message: string } }) => setCardErrors((prev) => ({ ...prev, [key]: event.error?.message }));
  const field = (key: keyof Billing, label: string | null, placeholder: string, extra: { autoComplete?: string; inputMode?: 'numeric' } = {}) => (
    <div className="mb-4">
      {label && (
        <label htmlFor={`apm-${key}`} className="my-1 block text-sm">
          {label}
        </label>
      )}
      <input
        id={`apm-${key}`}
        value={billing[key]}
        onChange={set(key)}
        placeholder={placeholder}
        aria-label={label ? undefined : placeholder}
        aria-invalid={show(key as keyof typeof errors) ? true : undefined}
        className={inputClassName}
        {...extra}
      />
      <FieldError message={show(key as keyof typeof errors)} />
    </div>
  );
  const cardBox = (children: ReactNode, className?: string) => <div className={cn('rounded-md bg-[#e2e2e2] p-5', className)}>{children}</div>;

  return (
    <form onSubmit={(event) => void onSubmit(event)} noValidate>
      <h2 className={sectionTitle}>{t('Credit or Debit Cards')}*</h2>
      <div className="flex flex-wrap gap-5">
        {cardBox(
          <>
            <label className={cardLabel}>
              {t('Card Number')}
              <span className={cn(elementBox, 'mt-2 font-normal normal-case')}>
                <CardNumberElement options={{ ...stripeStyle, showIcon: true, placeholder: t('Card Number') }} onChange={onCardChange('number')} />
              </span>
            </label>
            <div className="mt-3 grid grid-cols-[1fr_auto] gap-3.5">
              <div>
                <label htmlFor="apm-name" className={cardLabel}>
                  {t('Name on card')}
                </label>
                <input
                  id="apm-name"
                  value={billing.name}
                  onChange={set('name')}
                  maxLength={50}
                  autoComplete="cc-name"
                  placeholder={t('Cardholder Name')}
                  aria-invalid={show('name') ? true : undefined}
                  className={inputClassName}
                />
              </div>
              <label className={cn(cardLabel, 'w-[78px] text-right')}>
                MM/YY
                <span className={cn(elementBox, 'mt-2 py-[13px] font-normal')}>
                  <CardExpiryElement options={stripeStyle} onChange={onCardChange('expiry')} />
                </span>
              </label>
            </div>
          </>,
          'h-[230px] w-[375px] max-w-full max-[480px]:h-auto',
        )}
        {cardBox(
          <label className={cardLabel}>
            CVC
            <span className={cn(elementBox, 'mt-2 font-normal')}>
              <CardCvcElement options={stripeStyle} onChange={onCardChange('cvc')} />
            </span>
          </label>,
          'h-[230px] w-[355px] max-w-full max-[480px]:h-auto',
        )}
      </div>
      <div className="mt-2 space-y-1">
        {[cardErrors.number, cardErrors.expiry, cardErrors.cvc, show('name')].filter(Boolean).map((message) => (
          <FieldError key={message} message={message} />
        ))}
      </div>

      <h2 className={cn(sectionTitle, 'mt-4')}>{t('Billing Address')}</h2>
      <div className="lg:w-2/3">
        {field('line1', `${t('Address')}*`, t('Street Address, P.O Box, Company Name'), { autoComplete: 'address-line1' })}
        {field('line2', null, t('Apartment, Suite, Unit, Building, Floor etc'), { autoComplete: 'address-line2' })}
        {field('city', `${t('City')}*`, t('City'), { autoComplete: 'address-level2' })}
        {field('state', `${t('State / Province / Region')}*`, t('State / Province / Region'), { autoComplete: 'address-level1' })}
        <div className="mb-4">
          <label htmlFor="apm-country" className="my-1 block text-sm">
            {t('Country')}*
          </label>
          <select
            id="apm-country"
            value={billing.country}
            onChange={set('country')}
            autoComplete="country"
            aria-invalid={show('country') ? true : undefined}
            className={cn(inputClassName, 'cursor-pointer')}
          >
            <option value="">{t('Select Country')}</option>
            {COUNTRIES.map((country) => (
              <option key={country.code} value={country.code}>
                {country.name}
              </option>
            ))}
          </select>
          <FieldError message={show('country')} />
        </div>
        {field('postal_code', `${t('Zip Code')}*`, t('Zip Code'), { autoComplete: 'postal-code', inputMode: 'numeric' })}
        <div className="mb-4">
          <label htmlFor="apm-phone" className="my-1 block text-sm">
            {t('Phone Number')}*
          </label>
          <PhoneInput
            id="apm-phone"
            value={billing.phone}
            onChange={(phone) => setBilling({ ...billing, phone })}
            dialCode={dialCode}
            onDialCodeChange={setDialCode}
            maxLength={phoneRule(dialCode).max}
            placeholder={phoneRule(dialCode).max === 8 ? t('8 digit phone number') : t('Phone Number')}
            aria-invalid={show('phone') ? true : undefined}
            className="h-[50px] text-base"
          />
          <FieldError message={show('phone')} />
        </div>
        <label className="mb-1 flex items-start gap-2 text-[13px]">
          <input type="checkbox" checked={accepted} onChange={(event) => setAccepted(event.target.checked)} className="mt-[3px]" />
          {t('I accept the terms of use, rules and privacy policy of CureMedz')}
        </label>
        <FieldError message={show('terms')} />
        <button type="submit" disabled={!stripe || working} className={cn(smallButtonClassName, 'mt-4 inline-flex items-center gap-2')}>
          {t('Add Card')}
          {working && <Spinner className="size-4" />}
        </button>
      </div>
    </form>
  );
}

/** /myaccount/add-payment-method — save a card with a Stripe SetupIntent (Angular: AddPaymentMethodComponent). */
export function AddPaymentMethodView() {
  const t = useT();
  const configured = Boolean(env.stripePublishableKey);
  const setupIntent = useQuery({
    queryKey: ['setup-intent'],
    queryFn: paymentApi.setupIntent,
    enabled: configured,
    // A SetupIntent is single-use: get a fresh one per visit.
    gcTime: 0,
    staleTime: Infinity,
    retry: false,
  });

  return (
    <AccountCard>
      {!configured ? (
        <p className="py-8 text-center text-sm text-danger">{t('Card payment is not configured.')}</p>
      ) : setupIntent.isPending ? (
        <div className="grid place-items-center py-16">
          <Spinner className="size-8" />
        </div>
      ) : setupIntent.isError ? (
        <p role="alert" className="py-8 text-center text-sm text-danger">
          {errorMessage(setupIntent.error) || t('Unable to load payment')}
        </p>
      ) : (
        <Elements stripe={getStripe()}>
          <AddCardForm clientSecret={setupIntent.data} />
        </Elements>
      )}
    </AccountCard>
  );
}
