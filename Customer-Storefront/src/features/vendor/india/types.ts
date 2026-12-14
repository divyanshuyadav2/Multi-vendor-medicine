import type { VendorDetails } from '../shared/types';

type Value = string | number | null | undefined;

export interface IndiaBusinessDetails {
  /** The business name from the agreement step. */
  business_name?: Value;
  terms?: boolean | number | null;
  store_name?: Value;
  state?: Value;
  /** The district (labelled "City" on the business step). */
  city?: Value;
  neighborhood?: Value;
  pin_code?: Value;
  /** Building No. & Name or Flat or House No. */
  address_1?: Value;
  /** Street No. & Name. */
  address_2?: Value;
  business_website?: Value;
  calling_code?: Value;
  mobile?: Value;
  mobile_verified?: Value;
}

export interface IndiaBankDetails {
  user_bank_name?: Value;
  account_type?: Value;
  account_number?: Value;
  account_holder?: Value;
  ifsc_code?: Value;
  /** The tax step's individual PAN / GST numbers come back here. */
  pan_number?: Value;
  gst_number?: Value;
}

interface IndiaTaxAddress {
  state?: Value;
  /** The district. */
  city?: Value;
  neighborhood?: Value;
  address?: Value;
  pincode?: Value;
  country?: Value;
}

export interface IndiaMailingAddress {
  mailing_same_as_permanent?: boolean | number | null;
  po_box?: Value;
  mailing_state?: Value;
  mailing_city?: Value;
  mailing_neighborhood?: Value;
  mailing_address?: Value;
  mailing_pincode?: Value;
  country?: Value;
}

export interface IndiaTaxDetails {
  tax_payer?: Value;
  /** One entry: the individual or the legal-entity fields. */
  item?: Record<string, Value>[] | null;
  /** Legal-entity fields, read from the top level when resuming. */
  type_of_beneficial_owner?: Value;
  organization?: Value;
  incorporation_country?: Value;
  ruc?: Value;
  permanent_address?: IndiaTaxAddress | null;
  mailing_address?: IndiaMailingAddress | null;
}

interface IndiaVerificationAddress {
  state?: Value;
  /** Not on the India form; kept so a saved value is sent back unchanged. */
  district?: Value;
  township?: Value;
  /** The district select. */
  city?: Value;
  neighborhood?: Value;
  pincode?: Value;
  street?: Value;
  address?: Value;
  country?: Value;
}

export interface IndiaVerificationDetails {
  first_name?: Value;
  last_name?: Value;
  middle_name?: Value;
  dob?: Value;
  identity_type?: Value;
  id_no?: Value;
  id_expiry_date?: Value;
  /** Country of issuance name. */
  country?: Value;
  email?: Value;
  mobile?: Value;
  calling_code?: Value;
  permanent_address?: IndiaVerificationAddress | null;
}

/** vendor-signup-details for an India registration: one key per saved step (null until saved). */
export interface IndiaDetails extends VendorDetails {
  userBusinessDetails?: IndiaBusinessDetails | null;
  userBankDetails?: IndiaBankDetails | null;
  userTaxDetails?: IndiaTaxDetails | null;
  VerificationDetails?: IndiaVerificationDetails | null;
}

/** The agreement step's values, sent again with the business step. */
export interface IndiaLegalNameForm {
  legal_name: string;
  terms?: boolean;
  /** Only present when the agreement was passed in this visit. */
  marketplace?: number;
  device_type?: string;
}
