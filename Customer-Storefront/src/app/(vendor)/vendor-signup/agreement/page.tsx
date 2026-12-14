import type { Metadata } from 'next';
import { AgreementView } from '@/features/vendor/agreement/agreement-view';

export const metadata: Metadata = { title: 'Vendor Business Relationship Agreement' };

/** /vendor-signup/agreement: linked from the agreement checkbox of the first sign-up step. */
export default function VendorAgreementPage() {
  return <AgreementView />;
}
