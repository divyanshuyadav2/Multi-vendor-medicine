'use client';

import type { Control, FieldPathByValue, FieldValues } from 'react-hook-form';
import { useT } from '@/i18n/i18n-provider';
import type { TaxPayer } from '../../schema';
import { VendorFormSelect, VendorLabel } from './fields';

interface TaxPayerSelectProps<T extends FieldValues> {
  control: Control<T>;
  name: FieldPathByValue<T, string>;
  id: string;
  onPayerChange: (payer: TaxPayer) => void;
}

/** The "Tax classification" select of the tax step. */
export function TaxPayerSelect<T extends FieldValues>({ control, name, id, onPayerChange }: TaxPayerSelectProps<T>) {
  const t = useT();
  return (
    <>
      <VendorLabel htmlFor={id}>{t('Tax classification')}</VendorLabel>
      <VendorFormSelect
        control={control}
        name={name}
        id={id}
        options={[
          { value: 'individual', label: t('Individual') },
          { value: 'legal_entity', label: t('Legal Entity') },
        ]}
        onValueChange={(value) => onPayerChange(value as TaxPayer)}
      />
    </>
  );
}
