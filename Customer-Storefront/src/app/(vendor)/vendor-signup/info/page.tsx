import { Suspense } from 'react';
import type { Metadata } from 'next';
import { VendorAccountView } from '@/features/vendor/views/vendor-account-view';

export const metadata: Metadata = { title: 'Vendor sign up', robots: { index: false } };

/** /vendor-signup/info?email=&user_id=&lang= : name, password and marketplace. */
export default function VendorInfoPage() {
  return (
    <Suspense>
      <VendorAccountView />
    </Suspense>
  );
}
