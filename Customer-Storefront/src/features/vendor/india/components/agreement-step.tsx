'use client';

import { memo } from 'react';
import { type AgreementConfig, VendorAgreementStep } from '../../shared/components/agreement-step';
import type { AgreementStepProps } from '../../shared/components/vendor-signup-shell';
import { agreementSchema, legalNameForm } from '../schema';
import type { IndiaDetails, IndiaLegalNameForm } from '../types';

const CONFIG: AgreementConfig<IndiaLegalNameForm> = {
  idPrefix: 'india',
  texts: (t) => ({
    title: t('Business name & agreement'),
    label: t('Tell us your business name'),
    placeholder: t('Business name'),
    terms: t('I have read and agree to comply with and to be bound by the terms and condtions of'),
    link: t('Pantheia and Vendor Business Relationship Agreement'),
  }),
  schema: agreementSchema,
  maxLength: 100,
  // Plain link blue, underlined on hover only.
  linkClassName: 'text-[#007bff] hover:underline',
  requireValid: false,
  toastFreeName: true,
  toLegalName: legalNameForm,
};

/** Step 1, "Business name & agreement". */
export const AgreementStep = memo(function AgreementStep(props: AgreementStepProps<IndiaDetails, IndiaLegalNameForm>) {
  return <VendorAgreementStep {...props} config={CONFIG} />;
});
