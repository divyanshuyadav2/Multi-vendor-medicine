'use client';

import { memo, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { PANAMA_ID } from '@/features/address/utils';
import { useT } from '@/i18n/i18n-provider';
import { type AddressFields, useAddressCascade } from '../../shared/address-options';
import { VendorField, VendorFormSelect, VendorInput, VendorPhoneField, VendorRow, VendorSection } from '../../shared/components/fields';
import { StepActions } from '../../shared/components/step-actions';
import { VendorCard } from '../../shared/components/vendor-card';
import { VerificationDocuments } from '../../shared/components/verification-documents';
import type { VendorStepProps } from '../../shared/components/vendor-signup-shell';
import { useVendorCountries, useVendorFinalSubmit } from '../../shared/hooks';
import { MARKETPLACE } from '../../shared/types';
import { blockSpace, useVerificationDateLimits } from '../../shared/verification';
import { FORM_KEYS, verificationDefaults, verificationPayload, verificationSchema, type VerificationValues } from '../schema';
import type { PanamaDetails } from '../types';

const ADDRESS: AddressFields<VerificationValues> = {
  state: 'permanent_address.state',
  district: 'permanent_address.district',
  township: 'permanent_address.township',
};

/** Step 5, representative verification + documents + final submit. */
export const VerificationStep = memo(function VerificationStep({ saved, query, active, onPrevious }: VendorStepProps<PanamaDetails>) {
  const t = useT();
  const limits = useVerificationDateLimits();
  const final = useVendorFinalSubmit({
    marketplace: MARKETPLACE.panama,
    query,
    formKeys: FORM_KEYS,
    checkDocumentsFirst: false,
    closeEditLink: 'always',
    enabled: active,
  });
  const { data: countries } = useVendorCountries(active);
  // Panama stores the country id.
  const countryOptions = useMemo(() => countries?.map((country) => ({ value: String(country.id), label: country.name })) ?? [], [countries]);
  const [defaultValues] = useState(() => verificationDefaults(saved?.VerificationDetails));
  const form = useForm<VerificationValues>({
    resolver: zodResolver(verificationSchema),
    mode: 'onTouched',
    defaultValues,
  });
  const {
    register,
    control,
    handleSubmit,
    getValues,
    formState: { errors, isValid },
  } = form;
  const address = useAddressCascade({ form, countryId: PANAMA_ID, fields: ADDRESS, enabled: active });

  const p = errors.permanent_address;

  return (
    <VendorCard title={t('Verification of Representative or Point of Contact of the account')}>
      <form onSubmit={handleSubmit((values) => final.submit(verificationPayload(values, query.userId)))} noValidate className="flex flex-col">
        <VendorRow>
          <VendorField label={t('First name')} htmlFor="verify-first-name" error={errors.first_name?.message}>
            <VendorInput
              id="verify-first-name"
              maxLength={50}
              onKeyDown={blockSpace}
              placeholder={t('First name')}
              invalid={Boolean(errors.first_name)}
              {...register('first_name')}
            />
          </VendorField>
          <VendorField label={t('Middle name(Optional)')} htmlFor="verify-middle-name">
            <VendorInput id="verify-middle-name" maxLength={50} onKeyDown={blockSpace} placeholder={t('Middle name')} {...register('middle_name')} />
          </VendorField>
          <VendorField label={t('Last name')} htmlFor="verify-last-name" error={errors.last_name?.message}>
            <VendorInput id="verify-last-name" maxLength={50} placeholder={t('Last name')} invalid={Boolean(errors.last_name)} {...register('last_name')} />
          </VendorField>
          <VendorField label={t('Date of birth')} htmlFor="verify-dob" error={errors.dob?.message}>
            <VendorInput
              id="verify-dob"
              type="date"
              min={limits.minDob}
              max={limits.maxDob}
              className="h-[52px]"
              invalid={Boolean(errors.dob)}
              {...register('dob')}
            />
          </VendorField>
          <VendorField label={t('Email address')} htmlFor="verify-email" error={errors.email?.message}>
            <VendorInput id="verify-email" type="email" placeholder={t('Email address')} invalid={Boolean(errors.email)} {...register('email')} />
          </VendorField>
          <VendorPhoneField control={control} name="mobile" dialName="calling_code" id="verify-mobile" label={t('Mobile number')} maxLength={8} />
        </VendorRow>

        <VendorSection>{t('Permanent Address')}</VendorSection>
        <VendorRow className="mb-2.5">
          <VendorFormSelect
            control={control}
            name="permanent_address.state"
            id="verify-state"
            label={t('Province')}
            placeholder={t('Select Province')}
            options={address.options.provinces}
            onValueChange={address.onStateChange}
          />
          <VendorFormSelect
            control={control}
            name="permanent_address.district"
            id="verify-district"
            spacing="none"
            label={t('Districts')}
            placeholder={t('Select District')}
            options={address.options.districts}
            onValueChange={address.onDistrictChange}
          />
          <VendorFormSelect
            control={control}
            name="permanent_address.township"
            id="verify-township"
            spacing="none"
            label={t('Township')}
            placeholder={t('Select Township')}
            options={address.options.townships}
          />
          <VendorField label={t('Neighborhood')} htmlFor="verify-neighborhood" error={p?.neighborhood?.message}>
            <VendorInput
              id="verify-neighborhood"
              placeholder={t('Neighborhood')}
              invalid={Boolean(p?.neighborhood)}
              {...register('permanent_address.neighborhood')}
            />
          </VendorField>
          <VendorField className="lg:col-span-2" label={t('Street or Avenue')} htmlFor="verify-street" error={p?.street?.message}>
            <VendorInput id="verify-street" placeholder={t('Street or avenue')} invalid={Boolean(p?.street)} {...register('permanent_address.street')} />
          </VendorField>
          <VendorField
            className="lg:col-span-2"
            label={t('Name of Building, Floor, Office No., Apt. No., House No., etc.')}
            htmlFor="verify-address"
            error={p?.address?.message}
          >
            <VendorInput
              id="verify-address"
              placeholder={t('Name of Building, Floor, Office No., Apt. No., House No., etc.')}
              invalid={Boolean(p?.address)}
              {...register('permanent_address.address')}
            />
          </VendorField>
        </VendorRow>

        <VendorSection>{t('Document Details')}</VendorSection>
        <VendorRow>
          <VendorFormSelect
            control={control}
            name="identity_type"
            id="verify-identity-type"
            label={t('Select identity type')}
            placeholder={t('Select identity type')}
            options={[
              { value: 'passport', label: t('Passport') },
              { value: 'national_id_no', label: t('National Id No.') },
            ]}
          />
          <VendorField label={t('ID number')} htmlFor="verify-id-no" error={errors.id_no?.message}>
            <VendorInput id="verify-id-no" placeholder={t('ID number')} invalid={Boolean(errors.id_no)} {...register('id_no')} />
          </VendorField>
          <VendorFormSelect
            control={control}
            name="country"
            id="verify-country"
            label={t('Country of issuance')}
            placeholder={t('Select Country')}
            options={countryOptions}
          />
          <VendorField label={t('ID expiration date')} htmlFor="verify-id-expiry" error={errors.id_expiry_date?.message}>
            <VendorInput
              id="verify-id-expiry"
              type="date"
              min={limits.today}
              className="h-[52px]"
              invalid={Boolean(errors.id_expiry_date)}
              {...register('id_expiry_date')}
            />
          </VendorField>
        </VendorRow>
        <VerificationDocuments userId={query.userId} maxFileMb={5} enabled={active} />

        <StepActions
          onPrevious={onPrevious}
          onSave={() => final.save(verificationPayload(getValues(), query.userId))}
          // As in Angular, Submit stays greyed out until every field is valid and the documents are uploaded.
          nextDisabled={!isValid || !final.documentsComplete}
          nextLabel={t('Submit')}
          nextClassName="bg-brand-navy disabled:bg-brand-navy"
          pending={final.pending}
        />
      </form>
    </VendorCard>
  );
});
