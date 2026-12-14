'use client';

import { memo, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { PANAMA_ID } from '@/features/address/utils';
import { useT } from '@/i18n/i18n-provider';
import { type AddressFields, useAddressCascade } from '../../shared/address-options';
import { VendorField, VendorFormSelect, VendorInput, VendorPhoneField, VendorRow, VendorSection } from '../../shared/components/fields';
import { LocationPin } from '../../shared/components/location-pin';
import { StepActions } from '../../shared/components/step-actions';
import { VendorCard } from '../../shared/components/vendor-card';
import type { BusinessStepProps } from '../../shared/components/vendor-signup-shell';
import { useSaveVendorStep } from '../../shared/hooks';
import { MARKETPLACE } from '../../shared/types';
import { isBusinessComplete } from '../progress';
import { businessDefaults, businessPayload, businessSchema, type BusinessValues } from '../schema';
import type { LegalNameForm, PanamaDetails } from '../types';

const ADDRESS: AddressFields<BusinessValues> = {
  state: 'state',
  district: 'district',
  township: 'township',
  neighborhood: 'neighborhood',
  street: 'street',
  building: 'address',
  lat: 'lat',
  long: 'long',
};

/** Step 2, "Enter Business Details". */
export const BusinessStep = memo(function BusinessStep({
  saved,
  query,
  active,
  legalName,
  onPrevious,
  onComplete,
  onNext,
}: BusinessStepProps<PanamaDetails, LegalNameForm>) {
  const t = useT();
  const save = useSaveVendorStep(MARKETPLACE.panama, query.email, { onComplete, onNext });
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
  const mobileVerified = useWatch({ control, name: 'mobile_verified' });
  const address = useAddressCascade({ form, countryId: PANAMA_ID, fields: ADDRESS, enabled: active });

  /** Save and Next both post the step; only Next opens the next step once the server accepted it. */
  const submit = (viaNext: boolean) => {
    const payload = businessPayload(getValues(), legalName ?? { legal_name: String(saved?.userBusinessDetails?.business_name ?? '') }, query.userId);
    const complete = isBusinessComplete(payload.businessForm);
    save.submit(payload, { complete, advance: viaNext });
  };

  return (
    <VendorCard title={t('Enter Business Details')}>
      <form onSubmit={handleSubmit(() => submit(true))} noValidate className="flex flex-col">
        <VendorField label={t('Store Name')} htmlFor="business-store" error={errors.store_name?.message}>
          <VendorInput id="business-store" placeholder={t('Store Name')} invalid={Boolean(errors.store_name)} {...register('store_name')} />
        </VendorField>
        <VendorSection>{t('Main Store Address')}</VendorSection>
        <VendorRow>
          <VendorFormSelect
            control={control}
            name="state"
            id="business-state"
            spacing="none"
            label={t('Province')}
            placeholder={t('Select Province')}
            options={address.options.provinces}
            onValueChange={address.onStateChange}
          />
          <VendorFormSelect
            control={control}
            name="district"
            id="business-district"
            spacing="none"
            label={t('Districts')}
            placeholder={t('Select District')}
            options={address.options.districts}
            onValueChange={address.onDistrictChange}
          />
          <VendorFormSelect
            control={control}
            name="township"
            id="business-township"
            spacing="none"
            className="pt-5"
            label={t('Township')}
            placeholder={t('Select Township')}
            options={address.options.townships}
          />
          <VendorField className="pt-5" label={t('Neighborhood')} htmlFor="business-neighborhood" error={errors.neighborhood?.message}>
            <VendorInput id="business-neighborhood" placeholder={t('Neighborhood')} invalid={Boolean(errors.neighborhood)} {...register('neighborhood')} />
          </VendorField>
        </VendorRow>
        <VendorField label={t('Street or avenue')} htmlFor="business-street" error={errors.street?.message}>
          <div className="relative">
            <VendorInput id="business-street" placeholder={t('Street or avenue')} invalid={Boolean(errors.street)} {...register('street')} />
            <LocationPin pin={address.pin} />
          </div>
        </VendorField>
        <VendorField label={t('Name of Building, Floor, Office No., Apt. No., House No., etc.')} htmlFor="business-address" error={errors.address?.message}>
          <VendorInput
            id="business-address"
            placeholder={t('Name of Building, Floor, Office No., Apt. No., House No., etc.')}
            invalid={Boolean(errors.address)}
            {...register('address')}
          />
        </VendorField>
        <VendorField label={t('Website URL (www.example.com)')} htmlFor="business-website" error={errors.business_website?.message}>
          <VendorInput id="business-website" placeholder={t('Website URL')} invalid={Boolean(errors.business_website)} {...register('business_website')} />
        </VendorField>
        <VendorPhoneField
          control={control}
          name="mobile"
          dialName="calling_code"
          id="business-mobile"
          maxLength={8}
          label={
            <>
              {t('Mobile number')}
              {Boolean(mobileVerified) && ` (${t('verified')})`}
            </>
          }
        />
        <StepActions
          onPrevious={onPrevious}
          // Save shows every error, as a submit would, but posts whatever is filled in.
          onSave={async () => {
            // Show what's missing, but save either way and stay on this step.
            await trigger();
            submit(false);
          }}
          nextDisabled={!isValid}
          pending={save.isPending}
        />
      </form>
    </VendorCard>
  );
});
