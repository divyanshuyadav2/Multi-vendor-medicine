import { z } from 'zod';
import { CHANGE_PASSWORD_RULES_MESSAGE, isStrongPassword } from '@/features/auth/schemas';
import type { VendorDetails } from './shared/types';

/** A permissive e-mail pattern: it accepts addresses like "a@b". */
export const LOOSE_EMAIL_REGEX =
  /^(?=.{1,254}$)(?=.{1,64}@)[a-zA-Z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[a-zA-Z0-9!#$%&'*+/=?^_`{|}~-]+)*@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;

/** /vendor-signup. Only the "required" message is shown; a malformed address just keeps Next disabled. */
export const vendorEmailSchema = z.object({
  email: z.string().min(1, 'Please enter your email').regex(LOOSE_EMAIL_REGEX, 'Email must be a valid email address'),
});
export type VendorEmailValues = z.infer<typeof vendorEmailSchema>;

export const PASSWORD_MISMATCH_MESSAGE = 'The confirmed password must match the new password';

/**
 * /vendor-signup/info. The password pair is only validated for new accounts;
 * a saved account hides those fields.
 */
export function vendorAccountSchema(passwordRequired: boolean) {
  const password = passwordRequired ? z.string().min(1, 'Password is required').refine(isStrongPassword, CHANGE_PASSWORD_RULES_MESSAGE) : z.string();
  return z
    .object({
      first_name: z.string().min(1, 'First name is required'),
      last_name: z.string().min(1, 'Last name is required'),
      email: z.string().min(1, 'Please enter your email'),
      marketplace: z.string(),
      password,
      password_confirmation: passwordRequired ? z.string().min(1, 'Confirm password is required') : z.string(),
    })
    .refine((v) => !v.password_confirmation || v.password === v.password_confirmation, {
      path: ['password_confirmation'],
      message: PASSWORD_MISMATCH_MESSAGE,
    });
}
export type VendorAccountValues = z.infer<ReturnType<typeof vendorAccountSchema>>;

// ---------------------------------------------------------------- Helpers shared by the Panama and India steps

/** Only an empty value fails; spaces pass. */
export const required = (message: string) => z.string().min(1, message);

/** Saved values come back as strings, numbers or null; the forms work with strings. */
export function str(value: unknown) {
  return value === null || value === undefined ? '' : String(value);
}

export function num(value: unknown) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

/** An untouched select is saved as null (the API has always received null there). */
export const orNull = (value: string) => value || null;

export const WEBSITE_REGEX = /^www\.[\da-z.-]+\.[a-z.]{2,6}([/\w .-]*)?$/;

export const TAX_PAYERS = ['individual', 'legal_entity'] as const;
export type TaxPayer = (typeof TAX_PAYERS)[number];

/** Validates only the chosen tax classification's fields: the other group is not part of the step. */
export function addPayerIssues(
  values: { tax_payer: TaxPayer } & Record<TaxPayer, Record<string, string>>,
  messages: Record<TaxPayer, Record<string, string>>,
  ctx: z.RefinementCtx,
) {
  const payer = values.tax_payer;
  for (const [field, message] of Object.entries(messages[payer])) {
    if (!values[payer][field]) ctx.addIssue({ code: 'custom', path: [payer, field], message });
  }
}

/** `empty`'s keys, each read with `read` (or left empty when this classification isn't the saved one). */
export function fillFields<K extends string>(empty: Record<K, string>, enabled: boolean, read: (key: K) => unknown): Record<K, string> {
  return Object.fromEntries((Object.keys(empty) as K[]).map((key) => [key, enabled ? str(read(key)) : ''])) as Record<K, string>;
}

export interface AgreementValues {
  legal_name: string;
  terms: boolean;
}

/** A saved business means the agreement was already accepted. */
export function agreementDefaults(details: VendorDetails | null): AgreementValues {
  const business = details?.userBusinessDetails;
  return { legal_name: str(business?.business_name), terms: Boolean(business) };
}

/** The register keys each saved step is sent under, which differ per marketplace. */
export interface StepFormKeys {
  business: string;
  verification: string;
  bank: string;
  tax: string;
}

/** Final submit body (final_submit 1): every saved step of vendor-signup-details, renamed to the register keys. */
export function finalSubmitPayload(details: VendorDetails | null, userId: string | null, keys: StepFormKeys) {
  const business = details?.userBusinessDetails;
  return {
    ...(business && {
      [keys.business]: { ...business },
      LegalNameForm: { legal_name: business.business_name, terms: business.terms || false },
    }),
    ...(details?.VerificationDetails && { [keys.verification]: { ...details.VerificationDetails } }),
    ...(details?.userBankDetails && { [keys.bank]: { ...details.userBankDetails } }),
    ...(details?.userTaxDetails && { [keys.tax]: { ...details.userTaxDetails } }),
    user: details?.user,
    user_id: userId || null,
    final_submit: 1,
  };
}
