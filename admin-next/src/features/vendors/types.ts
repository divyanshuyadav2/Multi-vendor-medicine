/** A vendor's application status: 0 inactive, 1 pending, 2 approved, 3 disapproved. */
export type VendorStatus = 0 | 1 | 2 | 3;

export interface Vendor {
  id: number;
  first_name: string | null;
  last_name: string | null;
  email: string;
  business_name: string | null;
  store_name: string | null;
  role_id: number | null;
  role_name: string | null;
  status: VendorStatus;
}

/** A reviewer's comment on part of a vendor's application. `type` is the part: 0 business, 1 bank, 2 tax, 3 verification. */
export interface VendorComment {
  id: number;
  user_id: number;
  type: "0" | "1" | "2" | "3";
  comment: string;
  /** 0 waiting to be sent, 1 sent to the vendor. */
  status: string;
  comment_by: number;
}

export const SECTION_NAMES: Record<VendorComment["type"], string> = {
  "0": "Business Details",
  "1": "Bank Details",
  "2": "Tax Details",
  "3": "Verification Details",
};

type Value = string | number | boolean | null;
/** One part of the application as the API returns it (flat, the same keys for India and Panama). */
export type ApplicationSection = Record<string, Value>;

export interface ApplicationDocument {
  id: number;
  filename: string;
  document_type: string;
  url: string | null;
}

export interface ReviewComment {
  id: number;
  comment: string;
  /** 0 mail pending, 1 waiting reply, 2 in review, 3 resolved. */
  status: string;
  created_at: string | null;
  commented_by: { first_name: string; last_name: string };
}

export type CommentSectionKey =
  "business_details" | "bank_details" | "tax_details" | "verification_details";

/** A vendor's application as the admin reviews it (`GET admin/vendor-details/{id}`). */
export interface VendorApplication {
  user: {
    id: number;
    first_name: string | null;
    last_name: string | null;
    email: string;
    status: VendorStatus;
    country_id: number;
    created_at: string | null;
  };
  business: ApplicationSection | null;
  bank: ApplicationSection | null;
  tax: ApplicationSection | null;
  verification: ApplicationSection | null;
  documents: ApplicationDocument[];
  comments: Record<CommentSectionKey, ReviewComment[]>;
}
