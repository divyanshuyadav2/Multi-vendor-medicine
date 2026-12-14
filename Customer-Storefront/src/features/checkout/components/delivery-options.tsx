'use client';

import { useState, type ReactNode } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import Image from 'next/image';
import { MapPin } from 'lucide-react';
import { z } from 'zod';
import { PhoneInput } from '@/components/form/phone-input';
import { FieldError } from '@/components/ui/form-field';
import { DEFAULT_DIAL_CODE } from '@/data/calling-codes';
import { useT } from '@/i18n/i18n-provider';
import { errorMessage } from '@/lib/api/types';
import { isoDate } from '@/lib/format';
import { cn } from '@/lib/cn';
import { notify } from '@/lib/notify';
import { useCheckoutActions } from '../hooks';
import { DELIVERY_OPTIONS, type DeliveryOption, type SelfPickup } from '../types';

const today = () => isoDate(new Date());

const pickupSchema = z
  .object({
    receiver: z.string().trim().min(1, 'Receiver is required'),
    identification_no: z.string().trim().min(1, 'Identification No is required'),
    receiver_email: z.string().trim().min(1, 'Email is required').email('Please enter valid Email'),
    calling_code: z.string().min(1),
    phone_number: z.string(),
    pickup_date: z.string().min(1, 'Pick-up Date is required'),
    pickup_from: z.string().min(1, 'Pick-up time is required'),
    pickup_to: z.string().min(1, 'Pick-up time is required'),
  })
  .superRefine((value, ctx) => {
    // Angular: +507 needs exactly 8 digits, other codes 6–14.
    if (value.calling_code === '+507' ? !/^\d{8}$/.test(value.phone_number) : !/^\d{6,14}$/.test(value.phone_number)) {
      ctx.addIssue({
        code: 'custom',
        path: ['phone_number'],
        message: value.calling_code === '+507' ? 'Enter a valid 8 digit Panama phone number' : 'Phone No is required',
      });
    }
    if (value.pickup_date && value.pickup_date < today()) {
      ctx.addIssue({ code: 'custom', path: ['pickup_date'], message: 'Pick-up Date is required' });
    }
  });

type PickupValues = z.infer<typeof pickupSchema>;

const inputClassName =
  'block h-10 w-full rounded-[2.5px] border border-[#d4d5d9] bg-white px-3 text-sm text-[#282c3f] focus:border-[#535766] focus:outline-none aria-invalid:border-danger';

/** Self-pickup receiver form (Angular: delivery component self form). */
/** `initial`: the saved pickup details (Angular pre-filled the receiver fields, and the times + phone on Edit). */
function PickupForm({ initial, onSaved, onCancel }: { initial: SelfPickup | null; onSaved: (addressId: number) => void; onCancel?: () => void }) {
  const t = useT();
  const { saveSelfPickup } = useCheckoutActions();
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<PickupValues>({
    resolver: zodResolver(pickupSchema),
    mode: 'onTouched',
    defaultValues: {
      receiver: initial?.receiver ?? '',
      identification_no: initial?.identification_no ?? '',
      receiver_email: initial?.receiver_email ?? '',
      calling_code: initial?.calling_code || DEFAULT_DIAL_CODE,
      phone_number: initial?.phone_number ?? '',
      // Angular cleared the date so a new one must be picked.
      pickup_date: '',
      pickup_from: initial?.pickup_from ?? '',
      pickup_to: initial?.pickup_to ?? '',
    },
  });

  const onSubmit = handleSubmit(
    (values) =>
      saveSelfPickup.mutate(values, {
        onSuccess: (response) => {
          void notify.toast(response.message || t('Pickup details saved'), 'success');
          if (response.address_id) onSaved(Number(response.address_id));
        },
        onError: (error) => void notify.error(errorMessage(error)),
      }),
    // Angular also toasted the Panama phone rule.
    (invalid) => {
      if (invalid.phone_number?.message === 'Enter a valid 8 digit Panama phone number')
        void notify.toast(t('Panama phone number must be exactly 8 digits'), 'warning');
    },
  );

  const field = (name: keyof PickupValues, label: string, input: ReactNode) => (
    <label className="mb-4 block">
      <span className="mb-1 block text-xs font-medium text-[#535766]">{label}*</span>
      {input}
      <FieldError message={errors[name]?.message ? t(errors[name]!.message!) : undefined} />
    </label>
  );

  return (
    <form onSubmit={onSubmit} noValidate className="mt-3 border-t border-[#eaeaec] pt-4">
      {field(
        'receiver',
        t('Receiver'),
        <input {...register('receiver')} placeholder={t('Receiver')} className={inputClassName} aria-invalid={!!errors.receiver} />,
      )}
      {field(
        'identification_no',
        t("Receiver's Identification No"),
        <input
          {...register('identification_no')}
          placeholder={t('Receiver Identification No')}
          className={inputClassName}
          aria-invalid={!!errors.identification_no}
        />,
      )}
      {field(
        'receiver_email',
        t("Receiver's Email"),
        <input
          type="email"
          {...register('receiver_email')}
          placeholder={t('Receiver Email')}
          className={inputClassName}
          aria-invalid={!!errors.receiver_email}
        />,
      )}
      <div className="mb-4">
        <span className="mb-1 block text-xs font-medium text-[#535766]">{t('Phone No')}*</span>
        <Controller
          control={control}
          name="phone_number"
          render={({ field: phone }) => (
            <Controller
              control={control}
              name="calling_code"
              render={({ field: code }) => (
                <PhoneInput
                  value={phone.value}
                  onChange={phone.onChange}
                  onBlur={phone.onBlur}
                  dialCode={code.value}
                  onDialCodeChange={code.onChange}
                  placeholder={code.value === '+507' ? t('8 digit phone number') : t('Phone No')}
                  aria-invalid={!!errors.phone_number}
                />
              )}
            />
          )}
        />
        <FieldError message={errors.phone_number?.message ? t(errors.phone_number.message) : undefined} />
      </div>
      {field(
        'pickup_date',
        t('Pick-up Date'),
        <input type="date" min={today()} {...register('pickup_date')} className={inputClassName} aria-invalid={!!errors.pickup_date} />,
      )}
      <div className="grid gap-x-4 sm:grid-cols-2">
        {field(
          'pickup_from',
          t('Pick-up from'),
          <input type="time" {...register('pickup_from')} className={inputClassName} aria-invalid={!!errors.pickup_from} />,
        )}
        {field('pickup_to', t('Pick-up to'), <input type="time" {...register('pickup_to')} className={inputClassName} aria-invalid={!!errors.pickup_to} />)}
      </div>
      <div className="flex gap-2.5">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="h-10 flex-1 cursor-pointer rounded border border-[#d4d5d9] bg-white text-sm font-semibold tracking-[1px] text-[#282c3f] uppercase hover:border-[#535766]"
          >
            {t('Cancel')}
          </button>
        )}
        <button
          type="submit"
          disabled={saveSelfPickup.isPending}
          className="h-10 flex-1 cursor-pointer rounded bg-brand-orange text-sm font-semibold tracking-[1px] text-white uppercase disabled:opacity-60"
        >
          {saveSelfPickup.isPending ? t('Loading...') : t('Save')}
        </button>
      </div>
    </form>
  );
}

/**
 * Delivery type choice + self-pickup details (Angular: DeliveryComponent).
 * The parent keeps the selected option and the saved pickup id.
 */
export function DeliveryOptions({
  value,
  onChange,
  addressCount,
  pickup,
  onPickupSaved,
  onAddAddress,
}: {
  value: DeliveryOption;
  onChange: (value: DeliveryOption) => void;
  addressCount: number;
  pickup: SelfPickup | null;
  onPickupSaved: (addressId: number) => void;
  onAddAddress: () => void;
}) {
  const t = useT();
  const [editingPickup, setEditingPickup] = useState(false);

  return (
    <div>
      <ul className="space-y-2" role="radiogroup" aria-label={t('Delivery Options')}>
        {DELIVERY_OPTIONS.map((option) => {
          const active = option.value === value;
          return (
            <li
              key={option.value}
              // Angular: .addressBlocks-base-block. The pickup details / form live inside the Self-Pickup card.
              className="relative rounded border border-[#eaeaec] pt-[19px] pr-4 pb-[22px] pl-12 text-sm leading-[21px] text-text"
            >
              <div className="flex items-baseline justify-between gap-3">
                {/* Until chosen, the whole card selects the option (Angular: click on the block). */}
                <label className={cn('flex cursor-pointer items-baseline', !active && "after:absolute after:inset-0 after:content-['']")}>
                  <input type="radio" name="delivery-option" checked={active} onChange={() => onChange(option.value)} className="peer sr-only" />
                  {/* Angular's ring / filled-ring radio icons. */}
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 16 16"
                    aria-hidden
                    className={cn(
                      'absolute top-5 left-5 rounded-full peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand-orange',
                      active ? 'fill-brand-orange' : 'fill-black',
                    )}
                  >
                    <path
                      fillRule="evenodd"
                      d="M8 14.933A6.941 6.941 0 0 1 1.067 8 6.941 6.941 0 0 1 8 1.067 6.941 6.941 0 0 1 14.933 8 6.941 6.941 0 0 1 8 14.933M8 0C3.589 0 0 3.589 0 8s3.589 8 8 8 8-3.589 8-8-3.589-8-8-8"
                    />
                    {active && <path d="M8 3.429a4.571 4.571 0 1 0 0 9.143 4.571 4.571 0 0 0 0-9.143" />}
                  </svg>
                  <span>{t(option.name)}</span>
                  <span className="group relative z-10 ml-px inline-block size-5 -translate-y-[3px] self-center">
                    <Image src="/images/icons/info.png" alt={t(option.info)} width={20} height={20} />
                    <span
                      role="tooltip"
                      className="pointer-events-none absolute top-5 left-0 z-[60] ml-[15px] hidden w-[250px] rounded border border-[#eee] bg-white p-2.5 text-sm leading-5 font-normal whitespace-normal text-black shadow-[0_4px_12px_rgba(0,0,0,0.15)] group-hover:block before:absolute before:top-0.5 before:-left-[9px] before:inline-block before:rotate-[-225deg] before:border-r before:border-b before:border-[#dbdbdb] before:bg-white before:p-2 before:content-['']"
                    >
                      {t(option.info)}
                    </span>
                  </span>
                </label>
                {active && option.value === 'self_pickup' && pickup && !editingPickup && (
                  <button
                    type="button"
                    onClick={() => setEditingPickup(true)}
                    className="shrink-0 cursor-pointer text-[13px] font-semibold text-[#0078ff] hover:underline"
                  >
                    {t('Edit')}
                  </button>
                )}
              </div>

              {active &&
                option.value === 'self_pickup' &&
                (pickup && !editingPickup ? (
                  <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-2 gap-y-1 rounded bg-[#fafafa] px-3.5 py-3 text-[13px] leading-5">
                    <dt className="font-semibold text-[#282c3f]">{t('Pickup by')} :</dt>
                    <dd className="min-w-0 break-words text-[#535766]">{pickup.receiver}</dd>
                    {pickup.receiver_email && (
                      <>
                        <dt className="font-semibold text-[#282c3f]">{t('Email')} :</dt>
                        <dd className="min-w-0 break-words text-[#535766]">{pickup.receiver_email}</dd>
                      </>
                    )}
                    {pickup.phone_number && (
                      <>
                        <dt className="font-semibold text-[#282c3f]">{t('Phone No')} :</dt>
                        <dd className="text-[#535766]">
                          {pickup.calling_code} {pickup.phone_number}
                        </dd>
                      </>
                    )}
                    {pickup.pickup_from && pickup.pickup_to && (
                      <>
                        <dt className="font-semibold text-[#282c3f]">{t('Time')} :</dt>
                        <dd className="text-[#535766]">
                          {pickup.pickup_from} – {pickup.pickup_to}
                        </dd>
                      </>
                    )}
                  </dl>
                ) : (
                  <PickupForm
                    initial={pickup}
                    onCancel={pickup ? () => setEditingPickup(false) : undefined}
                    onSaved={(id) => {
                      setEditingPickup(false);
                      onPickupSaved(id);
                    }}
                  />
                ))}
            </li>
          );
        })}
      </ul>

      {value !== 'self_pickup' && addressCount < 1 && (
        <button
          type="button"
          onClick={onAddAddress}
          className="mt-4 flex w-full cursor-pointer items-center gap-3 rounded border border-dashed border-brand-orange p-4 text-left"
        >
          <MapPin className="size-5 shrink-0 text-brand-orange" aria-hidden />
          <span>
            <span className="block text-sm font-semibold">{t('Add address first')}</span>
            <small className="text-xs text-body">{t('Add or edit address on this page')}</small>
          </span>
        </button>
      )}
    </div>
  );
}
