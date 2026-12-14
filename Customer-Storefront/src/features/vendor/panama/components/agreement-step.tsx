'use client';

import { memo } from 'react';
import { type AgreementConfig, VendorAgreementStep } from '../../shared/components/agreement-step';
import type { AgreementStepProps } from '../../shared/components/vendor-signup-shell';
import { agreementSchema } from '../schema';
import type { LegalNameForm, PanamaDetails } from '../types';

const CONFIG: AgreementConfig<LegalNameForm> = {
  idPrefix: 'vendor',
  texts: (t) => ({
    title: t('Legal name & agreement'),
    label: `${t('Tell us your legal name (Enter the legal name as recorded in the')} ${t('Public Registry')})`,
    placeholder: t('Legal name'),
    terms: t('I have read and agree to comply with and to be bound by the terms and condtions of the'),
    link: t('Pantheia and Vendor Business Relationship Agreement'),
  }),
  schema: agreementSchema,
  linkClassName: 'text-sm text-[#00f] underline',
  requireValid: true,
  toastFreeName: false,
  toLegalName: (values) => values,
};

/** Step 1, "Legal name & agreement". */
export const AgreementStep = memo(function AgreementStep(props: AgreementStepProps<PanamaDetails, LegalNameForm>) {
  return <VendorAgreementStep {...props} config={CONFIG} />;
});
