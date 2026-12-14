'use client';

import { VendorSignupShell } from '../../shared/components/vendor-signup-shell';
import { AgreementStep } from '../components/agreement-step';
import { BankStep } from '../components/bank-step';
import { BusinessStep } from '../components/business-step';
import { TaxStep } from '../components/tax-step';
import { VerificationStep } from '../components/verification-step';
import { resumeProgress } from '../progress';

const STEPS = { Agreement: AgreementStep, Business: BusinessStep, Bank: BankStep, Tax: TaxStep, Verification: VerificationStep };

/** /vendor-signup/create?email=&user_id=[&tkn=]: the Panama registration. */
export function PanamaSignupView() {
  return <VendorSignupShell steps={STEPS} resume={resumeProgress} />;
}
