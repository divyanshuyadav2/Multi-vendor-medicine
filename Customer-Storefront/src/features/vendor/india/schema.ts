import { z } from 'zod';
import {
  addPayerIssues,
  fillFields,
  LOOSE_EMAIL_REGEX,
  orNull,
  required,
  str,
  TAX_PAYERS,
  WEBSITE_REGEX,
  type AgreementValues,
  type StepFormKeys,
  type TaxPayer,
} from '../schema';
import type { IndiaBankDetails, IndiaBusinessDetails, IndiaLegalNameForm, IndiaMailingAddress, IndiaTaxDetails, IndiaVerificationDetails } from './types';

const INDIA_CALLING_CODE = '+91';
const INDIA_COUNTRY = 'india';
/** Sent along with the agreement values in the business step (marketplace 1 = India). */
const AGREEMENT_EXTRAS = { marketplace: 1, device_type: 'website' } as const;

// ---------------------------------------------------------------- Agreement

export const agreementSchema = z.object({
  legal_name: required('Please enter your business name'),
  terms: z.boolean().refine(Boolean, 'Please accept terms and condition'),
});
/** LegalNameForm as sent with the business step: the agreement values plus marketplace and device_type. */
export function legalNameForm(values: AgreementValues): IndiaLegalNameForm {
  return { ...values, ...AGREEMENT_EXTRAS };
}

// ---------------------------------------------------------------- Business details

export const businessSchema = z.object({
  store_name: required('Store name is required'),
  business_website: required('Business website is required').regex(WEBSITE_REGEX, 'Enter a valid business website (example: www.example.com)'),
  calling_code: z.string(),
  mobile: required('Mobile Number is required').min(9, 'Not a valid number'),
  address_1: required('Building No. & Name or Flat or House No. is required'),
  address_2: required('This field is required'),
  state: required('State is required'),
  city: required('City is required'),
  neighborhood: required('Neighborhood is required'),
  pincode: required('PIN code is required'),
  mobile_verified: z.number(),
});
export type BusinessValues = z.infer<typeof businessSchema>;

export function businessDefaults(saved: IndiaBusinessDetails | null | undefined): BusinessValues {
  return {
    store_name: str(saved?.store_name),
    business_website: str(saved?.business_website),
    calling_code: str(saved?.calling_code) || INDIA_CALLING_CODE,
    mobile: str(saved?.mobile),
    address_1: str(saved?.address_1),
    address_2: str(saved?.address_2),
    state: str(saved?.state),
    city: str(saved?.city),
    neighborhood: str(saved?.neighborhood),
    pincode: str(saved?.pin_code),
    mobile_verified: Number(saved?.mobile_verified) || 0,
  };
}

/** vendor-signup-india-web body of the business step. */
export function businessPayload(values: BusinessValues, legalName: IndiaLegalNameForm, userId: string | null) {
  return {
    businessFormIndia: {
      store_name: values.store_name,
      state: orNull(values.state),
      city: orNull(values.city),
      pincode: values.pincode,
      calling_code: values.calling_code,
      address_2: values.address_2,
      address_1: values.address_1,
      neighborhood: values.neighborhood,
      business_website: values.business_website,
      mobile: values.mobile,
      mobile_verified: values.mobile_verified,
    },
    LegalNameForm: legalName,
    user_id: userId || null,
  };
}

// ---------------------------------------------------------------- Bank details

export const bankSchema = z
  .object({
    user_bank_name: required('Please select bank'),
    account_type: required('Please select account type'),
    account_number: required('Account number is required'),
    confirm_account_number: required('Confirm account number is required'),
    account_holder: required('Account holder name is required'),
    ifsc_code: required('IFSC code is required'),
  })
  .refine((v) => !v.confirm_account_number || v.account_number === v.confirm_account_number, {
    path: ['confirm_account_number'],
    message: 'Account number should be same as confirm account number',
  });
export type BankValues = z.infer<typeof bankSchema>;

/** India's account types are fixed, not loaded from the API. */
export const INDIA_ACCOUNT_TYPES = [
  { value: 'current', label: 'Current' },
  { value: 'savings', label: 'Savings' },
] as const;

export function bankDefaults(saved: IndiaBankDetails | null | undefined): BankValues {
  return {
    user_bank_name: str(saved?.user_bank_name),
    account_type: str(saved?.account_type),
    account_number: str(saved?.account_number),
    confirm_account_number: str(saved?.account_number),
    account_holder: str(saved?.account_holder),
    ifsc_code: str(saved?.ifsc_code),
  };
}

export function bankPayload(values: BankValues, userId: string | null) {
  return { bankDetailsFormIndia: values, user_id: userId || null };
}

// ---------------------------------------------------------------- Tax details

/** Field -> "required" message of each tax classification (only the chosen one is validated). */
const PAYER_MESSAGES = {
  individual: {
    fullname: 'Full name is required',
    citizenship_country: 'Country of citizenship is required',
    national_id_no: 'Aadhaar No. is required',
    pan_number: 'PAN No. is required',
    gst_number: 'GST No. is required',
  },
  legal_entity: {
    type_of_beneficial_owner: 'Type of Beneficial Owner is required',
    organization: 'Name of Organization is required',
    incorporation_country: 'Country of Incorporation is required',
    ruc: 'PAN is required',
  },
} as const;

/** A classification's fields when it is chosen afresh. */
export const EMPTY_PAYER = {
  individual: { fullname: '', citizenship_country: '', national_id_no: '', pan_number: '', gst_number: '' },
  legal_entity: { type_of_beneficial_owner: '', organization: '', incorporation_country: '', ruc: '' },
};

export const BENEFICIAL_OWNER_TYPES = [
  { value: 'Individual', label: 'Individual Beneficial Owner' },
  { value: 'Non-Individual', label: 'Non-Individual Beneficial Owner' },
] as const;

const taxAddressSchema = z.object({
  address: required('This field is required'),
  state: required('State is required'),
  city: required('District is required'),
  neighborhood: required('neighborhood is required'),
  pincode: required('PIN code is required'),
  country: z.string(),
});

const taxMailingSchema = z.object({
  mailing_same_as_permanent: z.boolean(),
  /** "(Optional)". */
  po_box: z.string(),
  mailing_address: required('This field is required'),
  mailing_state: required('State is required'),
  mailing_city: required('City is required'),
  mailing_neighborhood: required('neighborhood is required'),
  mailing_pincode: required('PIN code is required'),
  country: z.string(),
});
type TaxMailingValues = z.infer<typeof taxMailingSchema>;

export const taxSchema = z
  .object({
    tax_payer: z.enum(TAX_PAYERS),
    individual: z.object({ fullname: z.string(), citizenship_country: z.string(), national_id_no: z.string(), pan_number: z.string(), gst_number: z.string() }),
    legal_entity: z.object({ type_of_beneficial_owner: z.string(), organization: z.string(), incorporation_country: z.string(), ruc: z.string() }),
    permanent_address: taxAddressSchema,
    mailing_address: taxMailingSchema,
  })
  .superRefine((values, ctx) => addPayerIssues(values, PAYER_MESSAGES, ctx));
export type TaxValues = z.infer<typeof taxSchema>;

export function emptyTaxMailing(): TaxMailingValues {
  return {
    mailing_same_as_permanent: false,
    po_box: '',
    mailing_address: '',
    mailing_state: '',
    mailing_city: '',
    mailing_neighborhood: '',
    mailing_pincode: '',
    country: INDIA_COUNTRY,
  };
}

/** A saved mailing address is restored into the form. */
function taxMailingDefaults(saved: IndiaMailingAddress | null | undefined): TaxMailingValues {
  if (!saved) return emptyTaxMailing();
  return {
    mailing_same_as_permanent: Boolean(saved.mailing_same_as_permanent),
    po_box: str(saved.po_box),
    mailing_address: str(saved.mailing_address),
    mailing_state: str(saved.mailing_state),
    mailing_city: str(saved.mailing_city),
    mailing_neighborhood: str(saved.mailing_neighborhood),
    mailing_pincode: str(saved.mailing_pincode),
    country: INDIA_COUNTRY,
  };
}

/**
 * The individual's PAN / GST numbers come back on the bank details, and a legal
 * entity's fields at the top level of the tax details; `item` is the fallback.
 */
export function taxDefaults(saved: IndiaTaxDetails | null | undefined, bank: IndiaBankDetails | null | undefined): TaxValues {
  const payer: TaxPayer = saved?.tax_payer === 'legal_entity' ? 'legal_entity' : 'individual';
  const item = saved?.item?.[0] ?? {};
  const permanent = saved?.permanent_address;
  const individual = payer === 'individual';
  return {
    tax_payer: payer,
    individual: fillFields(EMPTY_PAYER.individual, individual, (key) =>
      key === 'pan_number' || key === 'gst_number' ? (bank?.[key] ?? item[key]) : item[key],
    ),
    legal_entity: fillFields(EMPTY_PAYER.legal_entity, !individual, (key) => saved?.[key] ?? item[key]),
    permanent_address: {
      address: str(permanent?.address),
      state: str(permanent?.state),
      city: str(permanent?.city),
      neighborhood: str(permanent?.neighborhood),
      pincode: str(permanent?.pincode),
      country: INDIA_COUNTRY,
    },
    mailing_address: taxMailingDefaults(saved?.mailing_address),
  };
}

/** Body of the tax step; `item` holds the chosen classification only. */
export function taxPayload(values: TaxValues, userId: string | null) {
  const { tax_payer, permanent_address: p, mailing_address: m } = values;
  return {
    taxDetailsFormIndia: {
      tax_payer,
      item: [values[tax_payer]],
      permanent_address: { state: p.state, city: p.city, neighborhood: p.neighborhood, address: p.address, pincode: p.pincode, country: INDIA_COUNTRY },
      mailing_address: {
        mailing_same_as_permanent: m.mailing_same_as_permanent,
        po_box: m.po_box,
        mailing_state: m.mailing_state,
        mailing_city: m.mailing_city,
        mailing_neighborhood: m.mailing_neighborhood,
        mailing_address: m.mailing_address,
        mailing_pincode: m.mailing_pincode,
        country: INDIA_COUNTRY,
      },
    },
    user_id: userId || null,
  };
}

// ---------------------------------------------------------------- Representative verification

/** Every field is validated, as on Panama. */
export const verificationSchema = z.object({
  first_name: required('First name is required'),
  last_name: required('Last name is required'),
  middle_name: z.string(),
  dob: required('Date of birth is required'),
  identity_type: required('identity type is required'),
  id_no: required('ID number is required'),
  id_expiry_date: required('ID expiration date is required'),
  country: required('Country is required'),
  email: required('Please enter email').regex(LOOSE_EMAIL_REGEX, 'Please enter valid email address'),
  mobile: required('Mobile number is required'),
  calling_code: z.string(),
  permanent_address: z.object({
    state: required('State is required'),
    district: z.string(),
    township: z.string(),
    city: required('City is required'),
    neighborhood: required('Neighborhood is required'),
    pincode: required('PIN code is required'),
    street: required('Street is required'),
    address: required('This field is required'),
    country: z.string(),
  }),
});
export type VerificationValues = z.infer<typeof verificationSchema>;

export function verificationDefaults(saved: IndiaVerificationDetails | null | undefined): VerificationValues {
  const address = saved?.permanent_address;
  return {
    first_name: str(saved?.first_name),
    last_name: str(saved?.last_name),
    middle_name: str(saved?.middle_name),
    dob: str(saved?.dob),
    identity_type: str(saved?.identity_type),
    id_no: str(saved?.id_no),
    id_expiry_date: str(saved?.id_expiry_date),
    country: str(saved?.country),
    email: str(saved?.email),
    mobile: str(saved?.mobile),
    calling_code: str(saved?.calling_code) || INDIA_CALLING_CODE,
    permanent_address: {
      state: str(address?.state),
      district: str(address?.district),
      township: str(address?.township),
      city: str(address?.city),
      neighborhood: str(address?.neighborhood),
      pincode: str(address?.pincode),
      street: str(address?.street),
      address: str(address?.address),
      country: INDIA_COUNTRY,
    },
  };
}

/** "Save" body of the last step (final_submit 0). */
export function verificationPayload(values: VerificationValues, userId: string | null) {
  const a = values.permanent_address;
  return {
    verificationFormIndia: {
      first_name: values.first_name,
      last_name: values.last_name,
      middle_name: values.middle_name,
      dob: values.dob,
      identity_type: orNull(values.identity_type),
      id_no: values.id_no,
      id_expiry_date: values.id_expiry_date,
      country: orNull(values.country),
      email: values.email,
      mobile: values.mobile,
      calling_code: values.calling_code,
      permanent_address: {
        state: a.state,
        district: a.district,
        township: a.township,
        neighborhood: a.neighborhood,
        street: a.street,
        address: a.address,
        city: orNull(a.city),
        pincode: orNull(a.pincode),
        country: INDIA_COUNTRY,
      },
    },
    user_id: userId || null,
    final_submit: 0,
  };
}

/** The register keys the saved steps are re-sent under by the final submit. */
export const FORM_KEYS: StepFormKeys = {
  business: 'businessFormIndia',
  verification: 'verificationFormIndia',
  bank: 'bankDetailsFormIndia',
  tax: 'taxDetailsFormIndia',
};
