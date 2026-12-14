import type { ApiResponse } from '@/lib/api/types';

/** Marketplace ids the API uses (`marketplace` / `country_id`). */
export const MARKETPLACE = { india: '1', panama: '2' } as const;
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
 * Each market narrows the step types (see panama/types.ts, india/types.ts).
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

export interface BankAccountType {
  id: number;
  bank_account_type: string;
}

export interface VendorCountry {
  id: number;
  name: string;
}

/** `document_type` values for vendor-document-upload, and the keys of get-documents. */
export type VendorDocumentType = 'identity_doc' | 'bank_or_credit' | 'certificate' | 'license' | 'bill';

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
