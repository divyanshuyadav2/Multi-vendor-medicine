import { isBlank, STEP, type Progress } from '../shared/progress';
import type { BankValues } from './schema';
import type { PanamaDetails } from './types';

/** Business fields the completion check skips. */
const BUSINESS_OPTIONAL = ['address_2', 'otp', 'pin_code', 'city'];

/** Every business field filled in (format errors don't count). */
export function isBusinessComplete(businessForm: Record<string, unknown>) {
  return Object.entries(businessForm).every(([key, value]) => BUSINESS_OPTIONAL.includes(key) || !isBlank(value));
}

/** Every field filled in and both account numbers equal. */
export function isBankComplete(values: BankValues) {
  return Object.values(values).every((value) => !isBlank(value)) && values.account_number === values.confirm_account_number;
}

/**
 * Where a saved registration resumes. Like Angular, it reopens the last saved
 * step (filled in), so a step only counts as done once the step after it has
 * been saved; the tax step counts as done once it is saved itself. The
 * agreement is done once a business name is saved: verifying the mobile number
 * creates the business record early, with only the phone in it.
 */
export function resumeProgress(details: PanamaDetails | null | undefined): Progress {
  const business = !isBlank(details?.userBusinessDetails?.business_name);
  const bank = Boolean(details?.userBankDetails);
  const tax = Boolean(details?.userTaxDetails);
  const verification = Boolean(details?.VerificationDetails);
  const step = !business ? STEP.agreement : !bank ? STEP.business : !tax ? STEP.bank : !verification ? STEP.tax : STEP.verification;
  return { step, completed: [business, bank, tax, tax, false] };
}
