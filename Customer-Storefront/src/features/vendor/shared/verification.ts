import { useState, type KeyboardEvent } from 'react';
import { isoDate } from '@/lib/format';
import type { VendorDocumentType } from './types';

/** The papers of an Indian medical retailer or supplier. Optional ones may be left out. */
export const INDIA_DOCUMENTS: { type: VendorDocumentType; label: string; optional?: boolean }[] = [
  { type: 'drug_licence', label: 'Upload Drug Licence (Form 20/21, 20A/21A or 20B/21B)' },
  { type: 'pharmacist_registration', label: 'Upload Registered Pharmacist Certificate (State Pharmacy Council)' },
  { type: 'gst_certificate', label: 'Upload GST Registration Certificate (all 3 pages)' },
  { type: 'pan_card', label: 'Upload PAN Card' },
  { type: 'aadhaar_card', label: 'Upload Aadhaar Card (front and back)' },
  { type: 'passport_photo', label: 'Upload Passport-size Photograph' },
  { type: 'cancelled_cheque', label: 'Upload Cancelled Cheque or Bank Statement' },
  { type: 'shop_establishment', label: 'Upload Shop & Establishment / Trade Licence (Optional)', optional: true },
  { type: 'address_proof', label: 'Upload Shop Address Proof (Electricity Bill or Rent Agreement) (Optional)', optional: true },
];

/** Submit needs at least one file of each required type. */
const REQUIRED_DOCUMENTS: VendorDocumentType[] = INDIA_DOCUMENTS.filter((doc) => !doc.optional).map((doc) => doc.type);

export function hasAllDocuments(counts: Partial<Record<VendorDocumentType, number>> | undefined) {
  return REQUIRED_DOCUMENTS.every((type) => Boolean(counts?.[type]));
}

/** Name fields don't take spaces. */
export function blockSpace(event: KeyboardEvent<HTMLInputElement>) {
  if (event.key === ' ') event.preventDefault();
}

/** Date limits, fixed for the visit: born 1950 or later and 18+, ID not expired. */
export function useVerificationDateLimits() {
  const [limits] = useState(() => {
    const today = new Date();
    return {
      minDob: '1950-01-01',
      maxDob: isoDate(new Date(today.getFullYear() - 18, today.getMonth(), today.getDate())),
      today: isoDate(today),
    };
  });
  return limits;
}
