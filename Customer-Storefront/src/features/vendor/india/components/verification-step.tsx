'use client';

import { memo, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { INDIA_ID } from '@/features/address/utils';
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
import type { IndiaDetails } from '../types';

const ADDRESS: AddressFields<VerificationValues> = { state: 'permanent_address.state', district: 'permanent_address.city' };

/** Step 5, representative verification + documents + final submit. */
export const VerificationStep = memo(function VerificationStep({ saved, query, active, onPrevious }: VendorStepProps<IndiaDetails>) {
  const t = useT();
  const limits = useVerificationDateLimits();
  const final = useVendorFinalSubmit({
    marketplace: MARKETPLACE.india,
    query,
    formKeys: FORM_KEYS,
    checkDocumentsFirst: true,
    closeEditLink: 'with-token',
    enabled: active,
  });
  const { data: countries } = useVendorCountries(active);
  const countryNames = useMemo(() => countries?.map((country) => country.name) ?? [], [countries]);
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
  const address = useAddressCascade({ form, countryId: INDIA_ID, fields: ADDRESS, enabled: active });

  const p = errors.permanent_address;

  return (
    <VendorCard title={t('Verification of Representative or Point of Contact of the account')}>
      <form onSubmit={handleSubmit((values) => final.submit(verificationPayload(values, query.userId)))} noValidate className="flex flex-col">
        <VendorRow>
          <VendorField label={t('First name')} htmlFor="india-verify-first-name" error={errors.first_name?.message}>
            <VendorInput
              id="india-verify-first-name"
              maxLength={50}
              onKeyDown={blockSpace}
              placeholder={t('First name')}
              invalid={Boolean(errors.first_name)}
              {...register('first_name')}
            />
          </VendorField>
          <VendorField label={t('Middle name(Optional)')} htmlFor="india-verify-middle-name">
            <VendorInput id="india-verify-middle-name" maxLength={50} onKeyDown={blockSpace} placeholder={t('Middle name')} {...register('middle_name')} />
          </VendorField>
          <VendorField label={t('Last name')} htmlFor="india-verify-last-name" error={errors.last_name?.message}>
            <VendorInput
              id="india-verify-last-name"
              maxLength={50}
              onKeyDown={blockSpace}
              placeholder={t('Last name')}
              invalid={Boolean(errors.last_name)}
              {...register('last_name')}
            />
          </VendorField>
          <VendorField label={t('Date of birth')} htmlFor="india-verify-dob" error={errors.dob?.message}>
            <VendorInput
              id="india-verify-dob"
              type="date"
              min={limits.minDob}
              max={limits.maxDob}
              className="h-[52px]"
              invalid={Boolean(errors.dob)}
              {...register('dob')}
            />
          </VendorField>
          <VendorField label={t('Email address')} htmlFor="india-verify-email" error={errors.email?.message}>
            <VendorInput id="india-verify-email" type="email" placeholder={t('Email address')} invalid={Boolean(errors.email)} {...register('email')} />
          </VendorField>
          {/* 14 digits, like the business step: an Indian mobile number has 10. */}
          <VendorPhoneField control={control} name="mobile" dialName="calling_code" id="india-verify-mobile" label={t('Mobile number')} maxLength={14} />
        </VendorRow>

        <VendorSection>{t('Permanent Address')}</VendorSection>
        <VendorRow className="mb-2.5">
          <VendorFormSelect
            control={control}
            name="permanent_address.state"
            id="india-verify-state"
            label={t('State')}
            placeholder={t('Select State')}
            options={address.options.provinces}
            onValueChange={address.onStateChange}
          />
          <VendorFormSelect
            control={control}
            name="permanent_address.city"
            id="india-verify-district"
            label={t('District')}
            placeholder={t('Select District')}
            options={address.options.districts}
          />
          <VendorField label={t('Neighborhood')} htmlFor="india-verify-neighborhood" error={p?.neighborhood?.message}>
            <VendorInput
              id="india-verify-neighborhood"
              placeholder={t('Neighborhood')}
              invalid={Boolean(p?.neighborhood)}
              {...register('permanent_address.neighborhood')}
            />
          </VendorField>
          <VendorField label={t('PIN code')} htmlFor="india-verify-pincode" error={p?.pincode?.message}>
            <VendorInput
              id="india-verify-pincode"
              maxLength={10}
              placeholder={t('PIN code')}
              invalid={Boolean(p?.pincode)}
              {...register('permanent_address.pincode')}
            />
          </VendorField>
          <VendorField className="lg:col-span-2" label={t('Street or Avenue')} htmlFor="india-verify-street" error={p?.street?.message}>
            <VendorInput id="india-verify-street" placeholder={t('Street or avenue')} invalid={Boolean(p?.street)} {...register('permanent_address.street')} />
          </VendorField>
          <VendorField
            className="lg:col-span-2"
            label={t('Name of Building, Floor, Office No., Apt. No., House No., etc.')}
            htmlFor="india-verify-address"
            error={p?.address?.message}
          >
            <VendorInput
              id="india-verify-address"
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
            id="india-verify-identity-type"
            label={t('Select identity type')}
            placeholder={t('Select Identity Type')}
            options={[
              { value: 'passport', label: t('Passport') },
              { value: 'national_id_no', label: t('National id no.') },
            ]}
          />
          <VendorField label={t('ID number')} htmlFor="india-verify-id-no" error={errors.id_no?.message}>
            <VendorInput id="india-verify-id-no" placeholder={t('ID number')} invalid={Boolean(errors.id_no)} {...register('id_no')} />
          </VendorField>
          {/* India stores the country name (Panama: the id). */}
          <VendorFormSelect
            control={control}
            name="country"
            id="india-verify-country"
            label={t('Country of issuance')}
            placeholder={t('Select Country')}
            options={countryNames}
            keepCurrent
          />
          <VendorField label={t('ID expiration date')} htmlFor="india-verify-id-expiry" error={errors.id_expiry_date?.message}>
            <VendorInput
              id="india-verify-id-expiry"
              type="date"
              min={limits.today}
              className="h-[52px]"
              invalid={Boolean(errors.id_expiry_date)}
              {...register('id_expiry_date')}
            />
          </VendorField>
        </VendorRow>
        <VerificationDocuments userId={query.userId} maxFileMb={10} enabled={active} />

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
