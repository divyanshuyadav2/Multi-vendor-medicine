import { isBlank, STEP, type Progress } from '../shared/progress';
import type { IndiaDetails } from './types';

const allFilled = (source: object | null | undefined, keys: string[]) =>
  Boolean(source) && keys.every((key) => !isBlank((source as Record<string, unknown>)[key]));

/** Saved business fields the resume check requires (calling_code / otp / legal_name are skipped). */
const BUSINESS_KEYS = ['store_name', 'business_website', 'mobile', 'address_1', 'address_2', 'state', 'city', 'neighborhood', 'pin_code'];
/** The resume check skips ifsc_code, pan_number and gst_number. */
const BANK_KEYS = ['user_bank_name', 'account_type', 'account_number', 'account_holder'];
const TAX_ADDRESS_KEYS = ['state', 'city', 'neighborhood', 'address', 'pincode'];
const TAX_MAILING_KEYS = ['mailing_state', 'mailing_city', 'mailing_neighborhood', 'mailing_address', 'mailing_pincode'];
/** The legal-entity fields are not checked, only an individual's. */
const TAX_INDIVIDUAL_KEYS = ['fullname', 'citizenship_country', 'national_id_no'];

/** The optional P.O. Box is not required: requiring it would leave a valid form unable to move on. */
function isTaxComplete(tax: IndiaDetails['userTaxDetails']) {
  if (!tax) return false;
  const individualOk = tax.tax_payer !== 'individual' || allFilled(tax.item?.[0], TAX_INDIVIDUAL_KEYS);
  return !isBlank(tax.tax_payer) && individualOk && allFilled(tax.permanent_address, TAX_ADDRESS_KEYS) && allFilled(tax.mailing_address, TAX_MAILING_KEYS);
}

/**
 * Where a saved registration resumes. The agreement counts as done once a
 * business name is saved (verifying the mobile number creates the business
 * record early, with only the phone in it). Like Angular, the stepper stays on the agreement
 * (name filled in) until the business step is complete, then opens the
 * first step after it that isn't.
 */
export function resumeProgress(details: IndiaDetails | null | undefined): Progress {
  const completed = [
    !isBlank(details?.userBusinessDetails?.business_name),
    allFilled(details?.userBusinessDetails, BUSINESS_KEYS),
    allFilled(details?.userBankDetails, BANK_KEYS),
    isTaxComplete(details?.userTaxDetails),
    false,
  ];
  const firstOpen = completed.findIndex((done) => !done);
  return { step: firstOpen === STEP.business ? STEP.agreement : firstOpen, completed };
}
