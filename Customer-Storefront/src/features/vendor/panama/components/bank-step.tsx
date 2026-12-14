'use client';

import { memo, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useT } from '@/i18n/i18n-provider';
import { VendorField, VendorFormSelect, VendorInput, VendorRow } from '../../shared/components/fields';
import { StepActions } from '../../shared/components/step-actions';
import { VendorCard } from '../../shared/components/vendor-card';
import type { VendorStepProps } from '../../shared/components/vendor-signup-shell';
import { useBankAccountTypes, useBanks, useSaveVendorStep } from '../../shared/hooks';
import { MARKETPLACE } from '../../shared/types';
import { isBankComplete } from '../progress';
import { bankDefaults, bankPayload, bankSchema, type BankValues } from '../schema';
import type { PanamaDetails } from '../types';

/** Step 3, "Bank Details". */
export const BankStep = memo(function BankStep({ saved, query, active, onPrevious, onComplete, onNext }: VendorStepProps<PanamaDetails>) {
  const t = useT();
  const save = useSaveVendorStep(MARKETPLACE.panama, query.email, { onComplete, onNext });
  const { data: banks } = useBanks(MARKETPLACE.panama, active);
  const { data: accountTypes } = useBankAccountTypes(MARKETPLACE.panama, active);
  const bankNames = useMemo(() => banks?.map((bank) => bank.bank_name) ?? [], [banks]);
  const accountTypeNames = useMemo(() => accountTypes?.map((type) => type.bank_account_type) ?? [], [accountTypes]);
  const [defaultValues] = useState(() => bankDefaults(saved?.userBankDetails));
  const {
    register,
    control,
    handleSubmit,
    getValues,
    trigger,
    formState: { errors, isValid },
  } = useForm<BankValues>({
    resolver: zodResolver(bankSchema),
    mode: 'onTouched',
    defaultValues,
  });

  /** Like the business step: Save stays on this step; only Next opens the next one once saved. */
  const submit = (viaNext: boolean) => {
    const values = getValues();
    // Nothing is saved while the account numbers differ, not even via Save.
    if (values.account_number !== values.confirm_account_number) return;
    const complete = isBankComplete(values);
    save.submit(bankPayload(values, query.userId), { complete, advance: viaNext });
  };

  return (
    <VendorCard title={t('Bank Details')}>
      <form onSubmit={handleSubmit(() => submit(true))} noValidate className="flex flex-col">
        <VendorRow>
          <VendorFormSelect
            control={control}
            name="user_bank_name"
            id="bank-name"
            label={t('Select bank')}
            placeholder={t('Select bank')}
            placeholderMode="plain"
            options={bankNames}
          />
          <VendorField label={t('Account holder name')} htmlFor="bank-holder" error={errors.account_holder?.message}>
            <VendorInput
              id="bank-holder"
              maxLength={50}
              placeholder={t('Account holder name')}
              invalid={Boolean(errors.account_holder)}
              {...register('account_holder')}
            />
          </VendorField>
          <VendorFormSelect
            control={control}
            name="account_type"
            id="bank-account-type"
            label={t('Select your account type')}
            placeholder={t('Select account type')}
            placeholderMode="plain"
            options={accountTypeNames}
          />
          <VendorField label={t('Account number')} htmlFor="bank-account-number" error={errors.account_number?.message}>
            <VendorInput
              id="bank-account-number"
              maxLength={50}
              placeholder={t('Account number')}
              invalid={Boolean(errors.account_number)}
              {...register('account_number')}
            />
          </VendorField>
          <VendorField label={t('Re-enter Account number')} htmlFor="bank-account-confirm" error={errors.confirm_account_number?.message}>
            <VendorInput
              id="bank-account-confirm"
              maxLength={50}
              placeholder={t('Confirm account number')}
              invalid={Boolean(errors.confirm_account_number)}
              {...register('confirm_account_number')}
            />
          </VendorField>
        </VendorRow>
        <StepActions
          onPrevious={onPrevious}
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
