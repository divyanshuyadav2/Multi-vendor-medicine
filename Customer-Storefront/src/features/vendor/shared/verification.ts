import { useState, type KeyboardEvent } from 'react';
import { isoDate } from '@/lib/format';
import type { VendorDocumentType } from './types';

/** The supporting documents listed under "Additional Supporting documents required". */
export const ADDITIONAL_DOCUMENTS: { type: VendorDocumentType; label: string }[] = [
  { type: 'bank_or_credit', label: 'Upload bank account or credit card statement' },
  { type: 'certificate', label: 'Upload certificate of public registry' },
  { type: 'license', label: 'Upload business license' },
  { type: 'bill', label: 'Upload utility bill' },
];

/** Submit needs at least one file of each type. */
const REQUIRED_DOCUMENTS: VendorDocumentType[] = ['identity_doc', ...ADDITIONAL_DOCUMENTS.map((doc) => doc.type)];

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
