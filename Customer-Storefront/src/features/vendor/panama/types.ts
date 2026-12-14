import type { VendorDetails } from '../shared/types';

type Value = string | number | null | undefined;

export interface PanamaBusinessDetails {
  /** The legal name from the agreement step. */
  business_name?: Value;
  terms?: boolean | number | null;
  store_name?: Value;
  state?: Value;
  /** The district. */
  city?: Value;
  township?: Value;
  neighborhood?: Value;
  street?: Value;
  address_1?: Value;
  business_website?: Value;
  calling_code?: Value;
  mobile?: Value;
  mobile_verified?: Value;
  lat?: Value;
  long?: Value;
}

export interface PanamaBankDetails {
  user_bank_name?: Value;
  account_type?: Value;
  account_number?: Value;
  account_holder?: Value;
}

export interface PanamaPermanentAddress {
  state?: Value;
  district?: Value;
  township?: Value;
  neighborhood?: Value;
  street?: Value;
  address?: Value;
  country?: Value;
  lat?: Value;
  long?: Value;
}

export interface PanamaMailingAddress {
  mailing_same_as_permanent?: boolean | number | null;
  po_box?: Value;
  region?: Value;
  mailing_state?: Value;
  mailing_district?: Value;
  mailing_township?: Value;
  mailing_neighborhood?: Value;
  mailing_street?: Value;
  mailing_address?: Value;
  country?: Value;
  mailing_lat?: Value;
  mailing_long?: Value;
}

export interface PanamaTaxDetails {
  tax_payer?: Value;
  /** One entry: the individual or the legal-entity fields. */
  item?: Record<string, Value>[] | null;
  permanent_address?: PanamaPermanentAddress | null;
  mailing_address?: PanamaMailingAddress | null;
}

export interface PanamaVerificationDetails {
  first_name?: Value;
  last_name?: Value;
  middle_name?: Value;
  dob?: Value;
  identity_type?: Value;
  id_no?: Value;
  id_expiry_date?: Value;
  /** Country of issuance id. */
  country?: Value;
  email?: Value;
  mobile?: Value;
  calling_code?: Value;
  permanent_address?: PanamaPermanentAddress | null;
}

/** vendor-signup-details for a Panama registration: one key per saved step (null until saved). */
export interface PanamaDetails extends VendorDetails {
  userBusinessDetails?: PanamaBusinessDetails | null;
  userBankDetails?: PanamaBankDetails | null;
  userTaxDetails?: PanamaTaxDetails | null;
  VerificationDetails?: PanamaVerificationDetails | null;
}

/** The agreement step's values, sent again with the business step. */
export interface LegalNameForm {
  legal_name: string;
  terms?: boolean;
}
