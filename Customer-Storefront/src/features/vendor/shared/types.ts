import type { ApiResponse } from '@/lib/api/types';

/** Marketplace id the API uses (`marketplace` / `country_id`). CureMedz serves India only. */
export const MARKETPLACE = { india: '1' } as const;
export type Marketplace = (typeof MARKETPLACE)[keyof typeof MARKETPLACE];

/** Query params every vendor sign-up screen passes along. */
export interface VendorQuery {
  email: string;
  /** Kept as the string from the URL: the API receives it as-is. */
  userId: string | null;
  /** One-time "edit your application" token from the admin e-mail. */
  tkn: string | null;
}

export interface VerifyEmailResponse extends ApiResponse {
  /** 0 = new e-mail, 1 = registered but unverified (an OTP was sent), 2 = already a vendor. */
  mail_exists?: number;
  user_id?: number | null;
  email?: string;
}

interface VendorUser {
  id?: number;
  first_name?: string | null;
  last_name?: string | null;
  email?: string | null;
  /** The marketplace the account registered for. */
  country_id?: number | string | null;
  device_type?: string | null;
}

/**
 * `vendor-signup-details` reply: one key per saved step (null until saved).
 * india/types.ts narrows the step types.
 */
export interface VendorDetails {
  user?: VendorUser | null;
  userBusinessDetails?: { business_name?: unknown; terms?: unknown } | null;
  userBankDetails?: object | null;
  userTaxDetails?: object | null;
  VerificationDetails?: object | null;
}

/** Reply of vendor-signup-<market>-web. */
export interface RegisterResponse extends ApiResponse {
  user_id?: number | string;
}

/** `profile-edit-status` reply when opened from an edit link (?tkn=). */
export interface EditTokenResponse extends VendorDetails, ApiResponse {
  /** 1 = the link is still valid. */
  profile_status?: number;
}

export interface Bank {
  id: number;
  bank_name: string;
}

export interface VendorCountry {
  id: number;
  name: string;
}

/** `document_type` values for vendor-document-upload (the papers of an Indian medical retailer or supplier), and the keys of get-documents. */
export type VendorDocumentType =
  | 'passport_photo'
  | 'aadhaar_card'
  | 'pan_card'
  | 'gst_certificate'
  | 'drug_licence'
  | 'pharmacist_registration'
  | 'shop_establishment'
  | 'cancelled_cheque'
  | 'address_proof';

export interface VendorDocument {
  id: number;
  filename: string;
  /** Link to the stored file. */
  path?: string;
}

export interface VendorDocuments {
  documents: Partial<Record<VendorDocumentType, VendorDocument[]>>;
  counts: Partial<Record<VendorDocumentType, number>>;
}
