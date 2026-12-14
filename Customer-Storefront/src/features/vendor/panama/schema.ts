import { z } from 'zod';
import { DEFAULT_DIAL_CODE } from '@/data/calling-codes';
import { addPayerIssues, fillFields, num, orNull, required, str, TAX_PAYERS, WEBSITE_REGEX, type StepFormKeys, type TaxPayer } from '../schema';
import type {
  LegalNameForm,
  PanamaBankDetails,
  PanamaBusinessDetails,
  PanamaMailingAddress,
  PanamaPermanentAddress,
  PanamaTaxDetails,
  PanamaVerificationDetails,
} from './types';

const PANAMA_COUNTRY = 'panama';

// ---------------------------------------------------------------- Agreement

export const agreementSchema = z.object({
  legal_name: required('Please enter your legal name'),
  terms: z.boolean().refine(Boolean, 'Please accept terms and conditions'),
});

// ---------------------------------------------------------------- Business details

export const businessSchema = z.object({
  store_name: required('Store Name is required'),
  state: required('Province is required'),
  district: required('District is required'),
  township: required('Township is required'),
  neighborhood: required('Neighborhood is required'),
  street: required('Street or avenue is required'),
  address: required('This field is required'),
  business_website: required('Website URL is required').regex(WEBSITE_REGEX, 'Website URL is not in a valid format'),
  calling_code: z.string(),
  mobile: required('Phone number is required').min(8, 'Not a valid number'),
  lat: z.number(),
  long: z.number(),
  mobile_verified: z.number(),
});
export type BusinessValues = z.infer<typeof businessSchema>;

export function businessDefaults(saved: PanamaBusinessDetails | null | undefined): BusinessValues {
  return {
    store_name: str(saved?.store_name),
    state: str(saved?.state),
    district: str(saved?.city),
    township: str(saved?.township),
    neighborhood: str(saved?.neighborhood),
    street: str(saved?.street),
    address: str(saved?.address_1),
    business_website: str(saved?.business_website),
    calling_code: str(saved?.calling_code) || DEFAULT_DIAL_CODE,
    mobile: str(saved?.mobile),
    lat: num(saved?.lat),
    long: num(saved?.long),
    mobile_verified: num(saved?.mobile_verified),
  };
}

/** vendor-signup-panama-web body of the business step. */
export function businessPayload(values: BusinessValues, legalName: LegalNameForm, userId: string | null) {
  return {
    businessForm: {
      store_name: values.store_name,
      city: '',
      state: orNull(values.state),
      district: orNull(values.district),
      township: orNull(values.township),
      neighborhood: values.neighborhood,
      street: values.street,
      address: values.address,
      business_website: values.business_website,
      calling_code: values.calling_code,
      mobile: values.mobile,
      long: values.long,
      lat: values.lat,
      mobile_verified: values.mobile_verified,
      country: PANAMA_COUNTRY,
    },
    LegalNameForm: legalName,
    user_id: userId || null,
  };
}

// ---------------------------------------------------------------- Bank details

const BANK_MISMATCH_MESSAGE = 'The re-entered account number should match the account number';

export const bankSchema = z
  .object({
    user_bank_name: required('Bank selection is required'),
    account_type: required('Account type is required'),
    account_number: required('Account number is required'),
    confirm_account_number: required('Confirm Account number is required'),
    account_holder: required('Account holder name is required'),
  })
  .refine((v) => !v.confirm_account_number || v.account_number === v.confirm_account_number, {
    path: ['confirm_account_number'],
    message: BANK_MISMATCH_MESSAGE,
  });
export type BankValues = z.infer<typeof bankSchema>;

export function bankDefaults(saved: PanamaBankDetails | null | undefined): BankValues {
  return {
    user_bank_name: str(saved?.user_bank_name),
    account_type: str(saved?.account_type),
    account_number: str(saved?.account_number),
    confirm_account_number: str(saved?.account_number),
    account_holder: str(saved?.account_holder),
  };
}

export function bankPayload(values: BankValues, userId: string | null) {
  return { bankDetailsForm: values, user_id: userId || null };
}

// ---------------------------------------------------------------- Tax details

const addressSchema = z.object({
  state: required('Province is required'),
  district: required('District is required'),
  township: required('Township is required'),
  neighborhood: required('Neighborhood is required'),
  street: required('Street or avenue is required'),
  address: required('This field is required'),
  country: z.string(),
  long: z.number(),
  lat: z.number(),
});

const mailingSchema = z.object({
  mailing_same_as_permanent: z.boolean(),
  po_box: z.string(),
  region: z.string(),
  mailing_state: z.string(),
  mailing_district: z.string(),
  mailing_township: z.string(),
  mailing_neighborhood: z.string(),
  mailing_street: z.string(),
  mailing_address: z.string(),
  country: z.string(),
  mailing_lat: z.number(),
  mailing_long: z.number(),
});
type MailingValues = z.infer<typeof mailingSchema>;
type MailingField = Exclude<keyof MailingValues, 'mailing_same_as_permanent' | 'country' | 'mailing_lat' | 'mailing_long'>;

const MAILING_MESSAGES: Record<MailingField, string> = {
  po_box: 'P.O Box is required',
  region: 'Region is required',
  mailing_state: 'Province is required',
  mailing_district: 'District is required',
  mailing_township: 'Township is required',
  mailing_neighborhood: 'Neighborhood is required',
  mailing_street: 'Street or avenue is required',
  mailing_address: 'This field is required',
};

/** The mailing fields mailingLayout reads. */
type MailingLayoutValues = Pick<
  MailingValues,
  'mailing_same_as_permanent' | 'po_box' | 'region' | 'mailing_street' | 'mailing_address' | 'mailing_township' | 'mailing_neighborhood'
>;

/**
 * Which mailing fields show and which are required. The address is either a
 * P.O. Box (+ region) or a street address: filling one hides the other.
 */
export function mailingLayout(mailing: MailingLayoutValues) {
  const same = mailing.mailing_same_as_permanent;
  const hasPoBox = Boolean(mailing.po_box || mailing.region);
  const hasStreet = Boolean(mailing.mailing_street || mailing.mailing_address);
  const hasAddress = hasStreet || Boolean(mailing.mailing_township || mailing.mailing_neighborhood);
  const showPoBox = !same && (hasPoBox || !hasStreet);
  const showStreet = same || !hasPoBox;

  const area: MailingField[] = ['mailing_state', 'mailing_district'];
  const local: MailingField[] = ['mailing_township', 'mailing_neighborhood'];
  const street: MailingField[] = ['mailing_street', 'mailing_address'];
  const poBox: MailingField[] = ['po_box', 'region'];
  let requiredFields: MailingField[];
  if (same) requiredFields = area;
  else if (hasPoBox) requiredFields = [...area, ...poBox, ...local];
  else if (hasAddress) requiredFields = [...area, ...local, ...street];
  else requiredFields = [...area, ...poBox, ...local, ...street];

  return { showPoBox, showStreet, requiredFields };
}

/** A classification's fields when it is chosen afresh. */
export const EMPTY_PAYER = {
  individual: { fullname: '', citizenship_country: '', national_id_no: '' },
  legal_entity: { type_of_beneficial_owner: '', organization: '', incorporation_country: '', ruc: '' },
};

const PAYER_MESSAGES = {
  individual: {
    fullname: 'Full Name is required',
    citizenship_country: 'Country of citizenship is required',
    national_id_no: 'National Id No. is required',
  },
  legal_entity: {
    type_of_beneficial_owner: 'Type of beneficial owner is required',
    organization: 'Name of organization is required',
    incorporation_country: 'Country of Incorporation is required',
    ruc: 'RUC is required',
  },
} as const;

export const taxSchema = z
  .object({
    tax_payer: z.enum(TAX_PAYERS),
    individual: z.object({ fullname: z.string(), citizenship_country: z.string(), national_id_no: z.string() }),
    legal_entity: z.object({ type_of_beneficial_owner: z.string(), organization: z.string(), incorporation_country: z.string(), ruc: z.string() }),
    permanent_address: addressSchema,
    mailing_address: mailingSchema,
  })
  .superRefine((values, ctx) => {
    addPayerIssues(values, PAYER_MESSAGES, ctx);
    for (const field of mailingLayout(values.mailing_address).requiredFields) {
      if (!values.mailing_address[field]) ctx.addIssue({ code: 'custom', path: ['mailing_address', field], message: MAILING_MESSAGES[field] });
    }
  });
export type TaxValues = z.infer<typeof taxSchema>;

function addressDefaults(saved: PanamaPermanentAddress | null | undefined) {
  return {
    state: str(saved?.state),
    district: str(saved?.district),
    township: str(saved?.township),
    neighborhood: str(saved?.neighborhood),
    street: str(saved?.street),
    address: str(saved?.address),
    country: PANAMA_COUNTRY,
  };
}

export function emptyMailing(): MailingValues {
  return {
    mailing_same_as_permanent: false,
    po_box: '',
    region: '',
    mailing_state: '',
    mailing_district: '',
    mailing_township: '',
    mailing_neighborhood: '',
    mailing_street: '',
    mailing_address: '',
    country: PANAMA_COUNTRY,
    mailing_lat: 0,
    mailing_long: 0,
  };
}

function mailingDefaults(saved: PanamaMailingAddress | null | undefined): MailingValues {
  if (!saved) return emptyMailing();
  return {
    mailing_same_as_permanent: Boolean(saved.mailing_same_as_permanent),
    po_box: str(saved.po_box),
    region: str(saved.region),
    mailing_state: str(saved.mailing_state),
    mailing_district: str(saved.mailing_district),
    mailing_township: str(saved.mailing_township),
    mailing_neighborhood: str(saved.mailing_neighborhood),
    mailing_street: str(saved.mailing_street),
    mailing_address: str(saved.mailing_address),
    country: PANAMA_COUNTRY,
    mailing_lat: num(saved.mailing_lat),
    mailing_long: num(saved.mailing_long),
  };
}

export function taxDefaults(saved: PanamaTaxDetails | null | undefined): TaxValues {
  const payer: TaxPayer = saved?.tax_payer === 'legal_entity' ? 'legal_entity' : 'individual';
  const item = saved?.item?.[0] ?? {};
  const permanent = saved?.permanent_address;
  return {
    tax_payer: payer,
    individual: fillFields(EMPTY_PAYER.individual, payer === 'individual', (key) => item[key]),
    legal_entity: fillFields(EMPTY_PAYER.legal_entity, payer === 'legal_entity', (key) => item[key]),
    permanent_address: { ...addressDefaults(permanent), long: num(permanent?.long), lat: num(permanent?.lat) },
    mailing_address: mailingDefaults(saved?.mailing_address),
  };
}

/** A number input's value as Angular sent it: a number, or null when empty. */
const numberOrNull = (value: string) => (value.trim() === '' ? null : Number(value));

/** Body of the tax step; `item` holds the chosen classification only. */
export function taxPayload(values: TaxValues, userId: string | null) {
  const { tax_payer, permanent_address, mailing_address } = values;
  const payer = tax_payer === 'legal_entity' ? { ...values.legal_entity, ruc: numberOrNull(values.legal_entity.ruc) } : values[tax_payer];
  return {
    taxForm: {
      tax_payer,
      item: [payer],
      permanent_address: { ...permanent_address, country: PANAMA_COUNTRY },
      mailing_address: { ...mailing_address, po_box: numberOrNull(mailing_address.po_box) },
    },
    user_id: userId || null,
  };
}

/** The beneficial-owner types, by language (the stored value is the shown text). */
export const BENEFICIAL_OWNER_TYPES = {
  en: [
    'Corporation',
    'Estate',
    'Government',
    'International organization',
    'Central bank of issue',
    'Tax-exempt organization',
    'Private foundation',
    'Complex trust',
    'Simple trust',
    'Grantor trust',
    'Partnership',
    'Limited liability company',
    'Cooperative',
    'Nonprofit organization',
    'Other type',
  ],
  es: [
    'Corporación',
    'Sucesión',
    'Gobierno',
    'Organización internacional',
    'Banco central emisor',
    'Organización exenta de impuestos',
    'Fundación privada',
    'Fideicomiso complejo',
    'Fideicomiso simple',
    'Fideicomiso otorgante',
    'Sociedad',
    'Sociedad de responsabilidad limitada',
    'Cooperativa',
    'Organización sin fines de lucro',
    'Otro tipo',
  ],
} as const;

// ---------------------------------------------------------------- Representative verification

const STRICT_EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

export const verificationSchema = z.object({
  first_name: required('First name is required'),
  last_name: required('Last name is required'),
  middle_name: z.string(),
  dob: required('Date of birth is required'),
  identity_type: required('identity type is required'),
  id_no: required('ID number is required'),
  id_expiry_date: required('ID expiration date is required'),
  country: required('Country is required'),
  email: required('Email is required').regex(STRICT_EMAIL_REGEX, 'Please enter a valid email address'),
  mobile: required('Mobile number is required').min(8, 'Not a valid number'),
  calling_code: z.string(),
  permanent_address: z.object({
    state: required('Province is required'),
    district: required('District is required'),
    township: required('Township is required'),
    neighborhood: required('Neighborhood is required'),
    street: required('Street is required'),
    address: required('This field is required'),
    country: z.string(),
  }),
});
export type VerificationValues = z.infer<typeof verificationSchema>;

export function verificationDefaults(saved: PanamaVerificationDetails | null | undefined): VerificationValues {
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
    calling_code: str(saved?.calling_code) || DEFAULT_DIAL_CODE,
    permanent_address: addressDefaults(saved?.permanent_address),
  };
}

/** "Save" body of the last step (final_submit 0). */
export function verificationPayload(values: VerificationValues, userId: string | null) {
  return {
    verificationForm: { ...values, identity_type: orNull(values.identity_type) },
    user_id: userId || null,
    final_submit: 0,
  };
}

/** The register keys the saved steps are re-sent under by the final submit. */
export const FORM_KEYS: StepFormKeys = { business: 'businessForm', verification: 'verificationForm', bank: 'bankDetailsForm', tax: 'taxForm' };
