'use client';

import { memo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { INDIA_ID } from '@/features/address/utils';
import { useT } from '@/i18n/i18n-provider';
import { type AddressFields, useAddressCascade } from '../../shared/address-options';
import { VendorField, VendorFormSelect, VendorInput, VendorPhoneField, VendorRow, VendorSection } from '../../shared/components/fields';
import { StepActions } from '../../shared/components/step-actions';
import { VendorCard } from '../../shared/components/vendor-card';
import type { BusinessStepProps } from '../../shared/components/vendor-signup-shell';
import { useSaveVendorStep } from '../../shared/hooks';
import { MARKETPLACE } from '../../shared/types';
import { businessDefaults, businessPayload, businessSchema, type BusinessValues } from '../schema';
import type { IndiaDetails, IndiaLegalNameForm } from '../types';
import { INDIA_NEXT_CLASS } from './styles';

const ADDRESS: AddressFields<BusinessValues> = { state: 'state', district: 'city' };

/** Step 2, "Enter Business Details". */
export const BusinessStep = memo(function BusinessStep({
  saved,
  query,
  active,
  legalName,
  onPrevious,
  onComplete,
  onNext,
}: BusinessStepProps<IndiaDetails, IndiaLegalNameForm>) {
  const t = useT();
  const save = useSaveVendorStep(MARKETPLACE.india, query.email, { onComplete, onNext });
  const [defaultValues] = useState(() => businessDefaults(saved?.userBusinessDetails));
  const form = useForm<BusinessValues>({
    resolver: zodResolver(businessSchema),
    mode: 'onTouched',
    defaultValues,
  });
  const {
    register,
    control,
    handleSubmit,
    getValues,
    trigger,
    formState: { errors, isValid },
  } = form;
  const address = useAddressCascade({ form, countryId: INDIA_ID, fields: ADDRESS, enabled: active });

  /** Save and Next both post the step and, once the server accepted it, open the next step when it is complete (as in Angular). */
  const submit = (advance: boolean, complete: boolean) => {
    const payload = businessPayload(getValues(), legalName ?? { legal_name: String(saved?.userBusinessDetails?.business_name ?? '') }, query.userId);
    save.submit(payload, { complete, advance });
  };

  return (
    <VendorCard title={t('Enter Business Details')}>
      <form onSubmit={handleSubmit(() => submit(true, true))} noValidate className="flex flex-col">
        <VendorField label={t('Store name')} htmlFor="india-store" error={errors.store_name?.message}>
          <VendorInput id="india-store" placeholder={t('Store name')} invalid={Boolean(errors.store_name)} {...register('store_name')} />
        </VendorField>
        <VendorField label={t('Your business website')} htmlFor="india-website" error={errors.business_website?.message}>
          <VendorInput
            id="india-website"
            placeholder={t('Your business website URL (example: www.example.com)')}
            invalid={Boolean(errors.business_website)}
            {...register('business_website')}
          />
        </VendorField>
        <VendorPhoneField control={control} name="mobile" dialName="calling_code" id="india-mobile" label={t('Mobile number')} maxLength={14} />
        <VendorSection>{t('Main Store Location')}</VendorSection>
        <VendorField label={t('Building No. & Name or Flat or House No.')} htmlFor="india-address-1" error={errors.address_1?.message}>
          <VendorInput
            id="india-address-1"
            placeholder={t('Building No. & Name or Flat or House No.')}
            invalid={Boolean(errors.address_1)}
            {...register('address_1')}
          />
        </VendorField>
        <VendorField label={t('Street No. & Name')} htmlFor="india-address-2" error={errors.address_2?.message}>
          <VendorInput id="india-address-2" placeholder={t('Street No. & Name')} invalid={Boolean(errors.address_2)} {...register('address_2')} />
        </VendorField>
        <VendorRow>
          <VendorFormSelect
            control={control}
            name="state"
            id="india-state"
            label={t('State')}
            placeholder={t('Select state')}
            options={address.options.provinces}
            onValueChange={address.onStateChange}
          />
          <VendorFormSelect
            control={control}
            name="city"
            id="india-city"
            label={t('City')}
            placeholder={t('Select District')}
            options={address.options.districts}
          />
          <VendorField label={t('Neighborhood')} htmlFor="india-neighborhood" error={errors.neighborhood?.message}>
            <VendorInput id="india-neighborhood" placeholder={t('Neighborhood')} invalid={Boolean(errors.neighborhood)} {...register('neighborhood')} />
          </VendorField>
          <VendorField label={t('PIN code')} htmlFor="india-pincode" error={errors.pincode?.message}>
            <VendorInput id="india-pincode" maxLength={10} placeholder={t('PIN code')} invalid={Boolean(errors.pincode)} {...register('pincode')} />
          </VendorField>
        </VendorRow>
        <StepActions
          onPrevious={onPrevious}
          onSave={async () => {
            // Save shows every error, as a submit would, but posts whatever is filled in; a valid form unlocks and opens the next step.
            const valid = await trigger();
            // Save stays on this step; only Next moves on.
            submit(false, valid);
          }}
          nextDisabled={!isValid}
          nextClassName={INDIA_NEXT_CLASS}
          pending={save.isPending}
        />
      </form>
    </VendorCard>
  );
});
