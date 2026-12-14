'use client';

import { memo, useMemo, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Collapse } from '@/components/ui/collapse';
import { INDIA_ID } from '@/features/address/utils';
import { useT } from '@/i18n/i18n-provider';
import { type AddressFields, useAddressCascade } from '../../shared/address-options';
import { VendorCheckbox, VendorField, VendorFormSelect, VendorInput, VendorLabel, VendorRow, VendorSection } from '../../shared/components/fields';
import { StepActions } from '../../shared/components/step-actions';
import { TaxPayerSelect } from '../../shared/components/tax-payer-select';
import { VendorCard } from '../../shared/components/vendor-card';
import type { VendorStepProps } from '../../shared/components/vendor-signup-shell';
import { useSaveVendorStep, useVendorCountries } from '../../shared/hooks';
import { MARKETPLACE } from '../../shared/types';
import { BENEFICIAL_OWNER_TYPES, EMPTY_PAYER, emptyTaxMailing, taxDefaults, taxPayload, taxSchema, type TaxValues } from '../schema';
import type { IndiaDetails } from '../types';
import { INDIA_NEXT_CLASS } from './styles';

// The two addresses keep separate district lists, so picking a mailing state leaves the permanent districts alone.
const PERMANENT: AddressFields<TaxValues> = { state: 'permanent_address.state', district: 'permanent_address.city' };
const MAILING: AddressFields<TaxValues> = { state: 'mailing_address.mailing_state', district: 'mailing_address.mailing_city' };

/** Step 4, "Tax Details". */
export const TaxStep = memo(function TaxStep({ saved, query, active, onPrevious, onComplete, onNext }: VendorStepProps<IndiaDetails>) {
  const t = useT();
  const save = useSaveVendorStep(MARKETPLACE.india, query.email, { onComplete, onNext });
  const { data: countries } = useVendorCountries(active);
  const countryNames = useMemo(() => countries?.map((country) => country.name) ?? [], [countries]);
  const [defaultValues] = useState(() => taxDefaults(saved?.userTaxDetails, saved?.userBankDetails));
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
    trigger,
    formState: { errors, isValid },
  } = form;
  const [taxPayer, same] = useWatch({ control, name: ['tax_payer', 'mailing_address.mailing_same_as_permanent'] });
  const permanent = useAddressCascade({ form, countryId: INDIA_ID, fields: PERMANENT, enabled: active });
  const mailing = useAddressCascade({ form, countryId: INDIA_ID, fields: MAILING, enabled: active });

  /** Same as permanent copies the permanent address; unticking clears it again (keeping the P.O. Box). */
  const toggleSame = (checked: boolean) => {
    const source = getValues('permanent_address');
    const current = getValues('mailing_address');
    setValue(
      'mailing_address',
      checked
        ? {
            ...current,
            mailing_same_as_permanent: true,
            mailing_state: source.state,
            mailing_city: source.city,
            mailing_address: source.address,
            mailing_neighborhood: source.neighborhood,
            mailing_pincode: source.pincode,
          }
        : { ...emptyTaxMailing(), po_box: current.po_box },
      { shouldValidate: true },
    );
  };

  // The hidden copy follows later edits of the permanent address.
  const submit = (advance: boolean, complete: boolean) => {
    if (getValues('mailing_address.mailing_same_as_permanent')) toggleSame(true);
    save.submit(taxPayload(getValues(), query.userId), { complete, advance });
  };

  const payerErrors = errors[taxPayer] as Record<string, { message?: string } | undefined> | undefined;
  const p = errors.permanent_address;
  const m = errors.mailing_address;

  return (
    <VendorCard title={t('Tax Details')}>
      <form onSubmit={handleSubmit(() => submit(true, true))} noValidate className="flex flex-col">
        {/* A new classification starts empty. */}
        <TaxPayerSelect control={control} name="tax_payer" id="india-tax-payer" onPayerChange={(payer) => setValue(payer, EMPTY_PAYER[payer])} />

        {taxPayer === 'legal_entity' ? (
          <VendorRow>
            <VendorFormSelect
              control={control}
              name="legal_entity.type_of_beneficial_owner"
              id="india-tax-owner-type"
              label={t('Type of Beneficial Owner')}
              placeholder={t('Select Type of Beneficial Owner')}
              placeholderMode="disabled"
              options={BENEFICIAL_OWNER_TYPES.map((type) => ({ value: type.value, label: t(type.label) }))}
            />
            <VendorField label={t('Name of Organization')} htmlFor="india-tax-organization" error={payerErrors?.organization?.message}>
              <VendorInput
                id="india-tax-organization"
                placeholder={t('Name of Organization')}
                invalid={Boolean(payerErrors?.organization)}
                {...register('legal_entity.organization')}
              />
            </VendorField>
            <VendorFormSelect
              control={control}
              name="legal_entity.incorporation_country"
              id="india-tax-incorporation"
              label={t('Country of Incorporation')}
              placeholder={t('Select Country of Incorporation')}
              placeholderMode="disabled"
              options={countryNames}
              keepCurrent
            />
            <VendorField label={t('PAN No.')} htmlFor="india-tax-ruc" error={payerErrors?.ruc?.message}>
              <VendorInput id="india-tax-ruc" placeholder={t('PAN No.')} invalid={Boolean(payerErrors?.ruc)} {...register('legal_entity.ruc')} />
            </VendorField>
          </VendorRow>
        ) : (
          <VendorRow>
            <VendorField label={t('Full name')} htmlFor="india-tax-fullname" error={payerErrors?.fullname?.message}>
              <VendorInput id="india-tax-fullname" placeholder={t('Full name')} invalid={Boolean(payerErrors?.fullname)} {...register('individual.fullname')} />
            </VendorField>
            <VendorField label={t('Country of citizenship')} htmlFor="india-tax-citizenship" error={payerErrors?.citizenship_country?.message}>
              <VendorInput
                id="india-tax-citizenship"
                placeholder={t('Country of citizenship')}
                invalid={Boolean(payerErrors?.citizenship_country)}
                {...register('individual.citizenship_country')}
              />
            </VendorField>
            <VendorField label={t('Aadhaar No.')} htmlFor="india-tax-aadhaar" error={payerErrors?.national_id_no?.message}>
              <VendorInput
                id="india-tax-aadhaar"
                placeholder={t('Enter Aadhaar No.')}
                invalid={Boolean(payerErrors?.national_id_no)}
                {...register('individual.national_id_no')}
              />
            </VendorField>
            <VendorField label={t('PAN No.')} htmlFor="india-tax-pan" error={payerErrors?.pan_number?.message}>
              <VendorInput
                id="india-tax-pan"
                placeholder={t('Enter PAN No')}
                invalid={Boolean(payerErrors?.pan_number)}
                {...register('individual.pan_number')}
              />
            </VendorField>
            <VendorField className="lg:col-span-2" label={t('GST No.')} htmlFor="india-tax-gst" error={payerErrors?.gst_number?.message}>
              <VendorInput
                id="india-tax-gst"
                placeholder={t('Enter GST NO')}
                invalid={Boolean(payerErrors?.gst_number)}
                {...register('individual.gst_number')}
              />
            </VendorField>
          </VendorRow>
        )}

        <VendorSection>{t('Permanent Address')}</VendorSection>
        <VendorRow>
          <VendorField className="lg:col-span-2" label={t('Address')} htmlFor="india-tax-address" error={p?.address?.message}>
            <VendorInput id="india-tax-address" placeholder={t('Enter address')} invalid={Boolean(p?.address)} {...register('permanent_address.address')} />
          </VendorField>
          <VendorFormSelect
            control={control}
            name="permanent_address.state"
            id="india-tax-state"
            label={t('State')}
            placeholder={t('Select State')}
            options={permanent.options.provinces}
            onValueChange={permanent.onStateChange}
          />
          <VendorFormSelect
            control={control}
            name="permanent_address.city"
            id="india-tax-district"
            label={t('District')}
            placeholder={t('Select District')}
            options={permanent.options.districts}
          />
          <VendorField label={t('Neighborhood')} htmlFor="india-tax-neighborhood" error={p?.neighborhood?.message}>
            <VendorInput
              id="india-tax-neighborhood"
              placeholder={t('neighborhood')}
              invalid={Boolean(p?.neighborhood)}
              {...register('permanent_address.neighborhood')}
            />
          </VendorField>
          <VendorField label={t('PIN code')} htmlFor="india-tax-pincode" error={p?.pincode?.message}>
            <VendorInput
              id="india-tax-pincode"
              maxLength={10}
              placeholder={t('PIN code')}
              invalid={Boolean(p?.pincode)}
              {...register('permanent_address.pincode')}
            />
          </VendorField>
        </VendorRow>

        {/* The caption and the checkbox share one form group, so they sit closer than a VendorSection. */}
        <div className="mb-2.5">
          <VendorLabel>
            <strong className="font-bold">{t('Mailing Address')}</strong>
          </VendorLabel>
          <VendorCheckbox
            id="india-tax-same"
            label={t('Same as main permanent address')}
            checked={same}
            onChange={(event) => toggleSame(event.target.checked)}
          />
        </div>
        <VendorRow>
          {/* Ticked: the mailing address is the permanent one, so its fields slide away (values still copied and sent). The P.O. Box isn't copied, so it stays. */}
          <Collapse open={!same} className="lg:col-span-2">
            <VendorField label={t('Address')} htmlFor="india-tax-mailing-address" error={m?.mailing_address?.message}>
              <VendorInput
                id="india-tax-mailing-address"
                placeholder={t('Enter address')}
                invalid={Boolean(m?.mailing_address)}
                {...register('mailing_address.mailing_address')}
              />
            </VendorField>
          </Collapse>
          <Collapse open={!same}>
            <VendorFormSelect
              control={control}
              name="mailing_address.mailing_state"
              id="india-tax-mailing-state"
              label={t('State')}
              placeholder={t('Select State')}
              options={mailing.options.provinces}
              onValueChange={mailing.onStateChange}
            />
          </Collapse>
          <Collapse open={!same}>
            <VendorFormSelect
              control={control}
              name="mailing_address.mailing_city"
              id="india-tax-mailing-district"
              label={t('District')}
              placeholder={t('Select District')}
              options={mailing.options.districts}
            />
          </Collapse>
          <Collapse open={!same}>
            <VendorField className="lg:col-span-2" label={t('Neighborhood')} htmlFor="india-tax-mailing-neighborhood" error={m?.mailing_neighborhood?.message}>
              <VendorInput
                id="india-tax-mailing-neighborhood"
                placeholder={t('neighborhood')}
                invalid={Boolean(m?.mailing_neighborhood)}
                {...register('mailing_address.mailing_neighborhood')}
              />
            </VendorField>
          </Collapse>
          <Collapse open={!same}>
            <VendorField label={t('PIN code')} htmlFor="india-tax-mailing-pincode" error={m?.mailing_pincode?.message}>
              <VendorInput
                id="india-tax-mailing-pincode"
                maxLength={10}
                placeholder={t('PIN code')}
                invalid={Boolean(m?.mailing_pincode)}
                {...register('mailing_address.mailing_pincode')}
              />
            </VendorField>
          </Collapse>
          <VendorField label={t('P.O. Box (Optional)')} htmlFor="india-tax-po-box">
            <VendorInput id="india-tax-po-box" placeholder={t('P.O Box')} {...register('mailing_address.po_box')} />
          </VendorField>
        </VendorRow>
        <StepActions
          onPrevious={onPrevious}
          onSave={async () => {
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
