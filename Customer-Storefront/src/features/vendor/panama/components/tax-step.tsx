'use client';

import { memo, useMemo, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Collapse } from '@/components/ui/collapse';
import { PANAMA_ID } from '@/features/address/utils';
import { useI18n } from '@/i18n/i18n-provider';
import { notify } from '@/lib/notify';
import { type AddressFields, useAddressCascade } from '../../shared/address-options';
import { VendorCheckbox, VendorField, VendorFormSelect, VendorInput, VendorLabel, VendorRow, VendorSection } from '../../shared/components/fields';
import { LocationPin } from '../../shared/components/location-pin';
import { StepActions } from '../../shared/components/step-actions';
import { TaxPayerSelect } from '../../shared/components/tax-payer-select';
import { VendorCard } from '../../shared/components/vendor-card';
import type { VendorStepProps } from '../../shared/components/vendor-signup-shell';
import { useSaveVendorStep, useVendorCountries } from '../../shared/hooks';
import { MARKETPLACE } from '../../shared/types';
import { BENEFICIAL_OWNER_TYPES, EMPTY_PAYER, emptyMailing, mailingLayout, taxDefaults, taxPayload, taxSchema, type TaxValues } from '../schema';
import type { PanamaDetails } from '../types';

const PERMANENT: AddressFields<TaxValues> = {
  state: 'permanent_address.state',
  district: 'permanent_address.district',
  township: 'permanent_address.township',
  neighborhood: 'permanent_address.neighborhood',
  street: 'permanent_address.street',
  building: 'permanent_address.address',
  lat: 'permanent_address.lat',
  long: 'permanent_address.long',
};

const MAILING: AddressFields<TaxValues> = {
  state: 'mailing_address.mailing_state',
  district: 'mailing_address.mailing_district',
  township: 'mailing_address.mailing_township',
  neighborhood: 'mailing_address.mailing_neighborhood',
  street: 'mailing_address.mailing_street',
  building: 'mailing_address.mailing_address',
  lat: 'mailing_address.mailing_lat',
  long: 'mailing_address.mailing_long',
};

/** Step 4, "Tax Details". */
export const TaxStep = memo(function TaxStep({ saved, query, active, onPrevious, onNext }: VendorStepProps<PanamaDetails>) {
  const { t, language } = useI18n();
  // Unlike the other steps, Save never unlocks the next header here; only Next does.
  const save = useSaveVendorStep(MARKETPLACE.panama, query.email, { onNext });
  const { data: countries } = useVendorCountries(active);
  const countryNames = useMemo(() => countries?.map((country) => country.name) ?? [], [countries]);
  const [defaultValues] = useState(() => taxDefaults(saved?.userTaxDetails));
  const form = useForm<TaxValues>({
    resolver: zodResolver(taxSchema),
    mode: 'onTouched',
    defaultValues,
  });
  const {
    register,
    control,
    handleSubmit,
    getValues,
    setValue,
    formState: { errors, isValid },
  } = form;
  const [taxPayer, same, poBox, region, mailingStreet, mailingAddress, mailingTownship, mailingNeighborhood] = useWatch({
    control,
    name: [
      'tax_payer',
      'mailing_address.mailing_same_as_permanent',
      'mailing_address.po_box',
      'mailing_address.region',
      'mailing_address.mailing_street',
      'mailing_address.mailing_address',
      'mailing_address.mailing_township',
      'mailing_address.mailing_neighborhood',
    ],
  });
  const permanent = useAddressCascade({ form, countryId: PANAMA_ID, fields: PERMANENT, enabled: active, clearNeighborhood: true });
  const mailing = useAddressCascade({ form, countryId: PANAMA_ID, fields: MAILING, enabled: active, clearNeighborhood: true });
  const layout = mailingLayout({
    mailing_same_as_permanent: same,
    po_box: poBox,
    region,
    mailing_street: mailingStreet,
    mailing_address: mailingAddress,
    mailing_township: mailingTownship,
    mailing_neighborhood: mailingNeighborhood,
  });

  /** Same as permanent copies the permanent address; unticking clears the mailing address. */
  const toggleSame = (checked: boolean) => {
    const source = getValues('permanent_address');
    setValue(
      'mailing_address',
      checked
        ? {
            ...emptyMailing(),
            mailing_same_as_permanent: true,
            mailing_state: source.state,
            mailing_district: source.district,
            mailing_township: source.township,
            mailing_neighborhood: source.neighborhood,
            mailing_street: source.street,
            mailing_address: source.address,
            country: source.country,
            mailing_lat: source.lat,
            mailing_long: source.long,
          }
        : emptyMailing(),
      { shouldValidate: true },
    );
  };

  // The hidden copy follows later edits of the permanent address.
  const submit = (advance: boolean) => {
    if (getValues('mailing_address.mailing_same_as_permanent')) toggleSame(true);
    save.submit(taxPayload(getValues(), query.userId), { advance });
  };

  const payerErrors = errors[taxPayer] as Record<string, { message?: string } | undefined> | undefined;
  const p = errors.permanent_address;
  const m = errors.mailing_address;

  return (
    <VendorCard title={t('Tax Details')}>
      <form onSubmit={handleSubmit(() => submit(true))} noValidate className="flex flex-col">
        {/* A new classification starts empty. */}
        <TaxPayerSelect control={control} name="tax_payer" id="tax-payer" onPayerChange={(payer) => setValue(payer, EMPTY_PAYER[payer])} />

        {taxPayer === 'legal_entity' ? (
          <VendorRow>
            <VendorFormSelect
              control={control}
              name="legal_entity.type_of_beneficial_owner"
              id="tax-owner-type"
              label={t('Type of beneficial owner')}
              placeholder={t('Select an option')}
              placeholderMode="disabled"
              options={BENEFICIAL_OWNER_TYPES[language]}
            />
            <VendorField label={t('Name of organization')} htmlFor="tax-organization" error={payerErrors?.organization?.message}>
              <VendorInput
                id="tax-organization"
                placeholder={t('Name of organization')}
                invalid={Boolean(payerErrors?.organization)}
                {...register('legal_entity.organization')}
              />
            </VendorField>
            <VendorFormSelect
              control={control}
              name="legal_entity.incorporation_country"
              id="tax-incorporation"
              label={t('Country of incorporation')}
              placeholder={t('Select Country of Incorporation')}
              placeholderMode="disabled"
              options={countryNames}
            />
            <VendorField label={`${t('RUC')}#`} htmlFor="tax-ruc" error={payerErrors?.ruc?.message}>
              <VendorInput id="tax-ruc" type="number" placeholder="RUC#" invalid={Boolean(payerErrors?.ruc)} {...register('legal_entity.ruc')} />
            </VendorField>
          </VendorRow>
        ) : (
          <VendorRow>
            <VendorField label={t('Full name')} htmlFor="tax-fullname" error={payerErrors?.fullname?.message}>
              <VendorInput id="tax-fullname" placeholder={t('Full name')} invalid={Boolean(payerErrors?.fullname)} {...register('individual.fullname')} />
            </VendorField>
            <VendorFormSelect
              control={control}
              name="individual.citizenship_country"
              id="tax-citizenship"
              label={t('Country of citizenship')}
              placeholder={t('Select Country of citizenship')}
              placeholderMode="disabled"
              options={countryNames}
            />
            <VendorField label={t('National Id No.')} htmlFor="tax-national-id" error={payerErrors?.national_id_no?.message}>
              <VendorInput
                id="tax-national-id"
                placeholder={t('National Id No.')}
                invalid={Boolean(payerErrors?.national_id_no)}
                {...register('individual.national_id_no')}
              />
            </VendorField>
          </VendorRow>
        )}

        <VendorSection>{t('Permanent Address')}</VendorSection>
        <VendorRow>
          <VendorFormSelect
            control={control}
            name="permanent_address.state"
            id="tax-state"
            label={t('Province')}
            placeholder={t('Select Province')}
            options={permanent.options.provinces}
            onValueChange={permanent.onStateChange}
          />
          <VendorFormSelect
            control={control}
            name="permanent_address.district"
            id="tax-district"
            label={t('Districts')}
            placeholder={t('Select District')}
            options={permanent.options.districts}
            onValueChange={permanent.onDistrictChange}
          />
          <VendorFormSelect
            control={control}
            name="permanent_address.township"
            id="tax-township"
            spacing="none"
            label={t('Township')}
            placeholder={t('Select Township')}
            options={permanent.options.townships}
          />
          <VendorField label={t('Neighborhood')} htmlFor="tax-neighborhood" error={p?.neighborhood?.message}>
            <VendorInput
              id="tax-neighborhood"
              placeholder={t('Neighborhood')}
              invalid={Boolean(p?.neighborhood)}
              {...register('permanent_address.neighborhood')}
            />
          </VendorField>
        </VendorRow>
        <VendorField label={t('Street or avenue')} htmlFor="tax-street" error={p?.street?.message}>
          <div className="relative">
            <VendorInput id="tax-street" placeholder={t('Street or avenue')} invalid={Boolean(p?.street)} {...register('permanent_address.street')} />
            <LocationPin pin={permanent.pin} />
          </div>
        </VendorField>
        <VendorField label={t('Name of Building, Floor, Office No., Apt. No., House No., etc.')} htmlFor="tax-address" error={p?.address?.message}>
          <VendorInput
            id="tax-address"
            placeholder={t('Name of Building, Floor, Office No., Apt. No., House No., etc.')}
            invalid={Boolean(p?.address)}
            {...register('permanent_address.address')}
          />
        </VendorField>

        <div>
          <VendorLabel>
            <strong className="font-bold">{t('Mailing Address')}</strong>
          </VendorLabel>
          <div className="mb-2.5">
            <VendorCheckbox
              id="tax-mailing-same"
              checked={same}
              onChange={(event) => toggleSame(event.target.checked)}
              label={t('Same as main permanent address')}
            />
          </div>
        </div>

        {/* Ticked: the mailing address is the permanent one, so its fields slide away (values still copied and sent). */}
        <Collapse open={!same}>
          <VendorRow>
            <VendorFormSelect
              control={control}
              name="mailing_address.mailing_state"
              id="tax-mailing-state"
              label={t('Province')}
              placeholder={t('Select Province')}
              options={mailing.options.provinces}
              onValueChange={mailing.onStateChange}
            />
            <VendorFormSelect
              control={control}
              name="mailing_address.mailing_district"
              id="tax-mailing-district"
              label={t('Districts')}
              placeholder={t('Select District')}
              options={mailing.options.districts}
              onValueChange={mailing.onDistrictChange}
            />
            <VendorFormSelect
              control={control}
              name="mailing_address.mailing_township"
              id="tax-mailing-township"
              spacing="none"
              label={t('Township')}
              placeholder={t('Select Township')}
              options={mailing.options.townships}
            />
            <VendorField label={t('Neighborhood')} htmlFor="tax-mailing-neighborhood" error={m?.mailing_neighborhood?.message}>
              <VendorInput
                id="tax-mailing-neighborhood"
                placeholder={t('Neighborhood')}
                invalid={Boolean(m?.mailing_neighborhood)}
                {...register('mailing_address.mailing_neighborhood')}
              />
            </VendorField>
            {layout.showStreet && (
              <>
                <VendorField className="lg:col-span-2" label={t('Street or avenue')} htmlFor="tax-mailing-street" error={m?.mailing_street?.message}>
                  <div className="relative">
                    <VendorInput
                      id="tax-mailing-street"
                      placeholder={t('Street or avenue')}
                      invalid={Boolean(m?.mailing_street)}
                      {...register('mailing_address.mailing_street')}
                    />
                    <LocationPin
                      onOpen={() => {
                        if (!same) return true;
                        void notify.toast(t('Cannot modify location when same as permanent address'), 'error');
                        return false;
                      }}
                      pin={mailing.pin}
                    />
                  </div>
                </VendorField>
                <VendorField
                  className="lg:col-span-2"
                  label={t('Name of Building, Floor, Office No., Apt. No., House No., etc.')}
                  htmlFor="tax-mailing-address"
                  error={m?.mailing_address?.message}
                >
                  <VendorInput
                    id="tax-mailing-address"
                    placeholder={t('Name of Building, Floor, Office No., Apt. No., House No., etc.')}
                    invalid={Boolean(m?.mailing_address)}
                    {...register('mailing_address.mailing_address')}
                  />
                </VendorField>
              </>
            )}
            {layout.showPoBox && (
              <>
                <VendorField label={t('P.O. Box')} htmlFor="tax-po-box" error={m?.po_box?.message}>
                  <VendorInput id="tax-po-box" type="number" placeholder={t('P.O. Box')} invalid={Boolean(m?.po_box)} {...register('mailing_address.po_box')} />
                </VendorField>
                <VendorField label={t('Region')} htmlFor="tax-region" error={m?.region?.message}>
                  <VendorInput id="tax-region" placeholder={t('Region')} invalid={Boolean(m?.region)} {...register('mailing_address.region')} />
                </VendorField>
              </>
            )}
          </VendorRow>
        </Collapse>
        <StepActions onPrevious={onPrevious} onSave={() => submit(false)} nextDisabled={!isValid} pending={save.isPending} />
      </form>
    </VendorCard>
  );
});
