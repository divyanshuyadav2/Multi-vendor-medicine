'use client';

import { memo, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useT } from '@/i18n/i18n-provider';
import { VendorField, VendorFormSelect, VendorInput, VendorRow } from '../../shared/components/fields';
import { StepActions } from '../../shared/components/step-actions';
import { VendorCard } from '../../shared/components/vendor-card';
import type { VendorStepProps } from '../../shared/components/vendor-signup-shell';
import { useBanks, useSaveVendorStep } from '../../shared/hooks';
import { MARKETPLACE } from '../../shared/types';
import { bankDefaults, bankPayload, bankSchema, INDIA_ACCOUNT_TYPES, type BankValues } from '../schema';
import type { IndiaDetails } from '../types';
import { INDIA_NEXT_CLASS } from './styles';

/** Step 3, "Bank details". */
export const BankStep = memo(function BankStep({ saved, query, active, onPrevious, onComplete, onNext }: VendorStepProps<IndiaDetails>) {
  const t = useT();
  const save = useSaveVendorStep(MARKETPLACE.india, query.email, { onComplete, onNext });
  const { data: banks } = useBanks(MARKETPLACE.india, active);
  const bankNames = useMemo(() => banks?.map((bank) => bank.bank_name) ?? [], [banks]);
  const [defaultValues] = useState(() => bankDefaults(saved?.userBankDetails));
  const {
    register,
    control,
    handleSubmit,
    getValues,
    getFieldState,
    trigger,
    formState: { errors, isValid },
  } = useForm<BankValues>({
    resolver: zodResolver(bankSchema),
    mode: 'onTouched',
    defaultValues,
  });

  /** Unlike Panama, Save posts even while the account numbers differ. */
  const submit = (advance: boolean, complete: boolean) => save.submit(bankPayload(getValues(), query.userId), { complete, advance });

  return (
    <VendorCard title={t('Bank details')}>
      <form onSubmit={handleSubmit(() => submit(true, true))} noValidate className="flex flex-col">
        <VendorRow>
          <VendorFormSelect
            control={control}
            name="user_bank_name"
            id="india-bank-name"
            label={t('Select bank')}
            placeholder={t('Select bank')}
            placeholderMode="plain"
            options={bankNames}
            keepCurrent
          />
          <VendorField label={t('Account holder name')} htmlFor="india-bank-holder" error={errors.account_holder?.message}>
            <VendorInput
              id="india-bank-holder"
              maxLength={50}
              placeholder={t('Account holder name')}
              invalid={Boolean(errors.account_holder)}
              {...register('account_holder')}
            />
          </VendorField>
          <VendorFormSelect
            control={control}
            name="account_type"
            id="india-bank-account-type"
            label={t('Select your account type')}
            placeholder={t('Select account type')}
            placeholderMode="plain"
            options={INDIA_ACCOUNT_TYPES.map((type) => ({ value: type.value, label: t(type.label) }))}
          />
          <VendorField label={t('Account number')} htmlFor="india-bank-account-number" error={errors.account_number?.message}>
            <VendorInput
              id="india-bank-account-number"
              maxLength={50}
              placeholder={t('Account number')}
              invalid={Boolean(errors.account_number)}
              {...register('account_number', {
                // Re-check the match once the confirmation has been visited.
                onChange: () => getFieldState('confirm_account_number').isTouched && void trigger('confirm_account_number'),
              })}
            />
          </VendorField>
          <VendorField label={t('Re-enter account number')} htmlFor="india-bank-account-confirm" error={errors.confirm_account_number?.message}>
            <VendorInput
              id="india-bank-account-confirm"
              maxLength={50}
              placeholder={t('Confirm account number')}
              invalid={Boolean(errors.confirm_account_number)}
              {...register('confirm_account_number')}
            />
          </VendorField>
          <VendorField label={t('IFSC code')} htmlFor="india-bank-ifsc" error={errors.ifsc_code?.message}>
            <VendorInput
              id="india-bank-ifsc"
              maxLength={15}
              placeholder={t('IFSC code')}
              invalid={Boolean(errors.ifsc_code)}
              // IFSC codes are upper case: shown as typed in capitals, and stored that way.
              {...register('ifsc_code', { setValueAs: (value: string) => value.toUpperCase() })}
              onInput={(event) => {
                const input = event.currentTarget;
                const upper = input.value.toUpperCase();
                if (upper !== input.value) {
                  const caret = input.selectionStart;
                  input.value = upper;
                  input.setSelectionRange(caret, caret);
                }
              }}
            />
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
