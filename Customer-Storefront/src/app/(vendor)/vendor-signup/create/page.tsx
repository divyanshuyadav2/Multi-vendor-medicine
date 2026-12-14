import { Suspense } from 'react';
import type { Metadata } from 'next';
import { LoaderOverlay } from '@/components/ui/loader-overlay';
import { PanamaSignupView } from '@/features/vendor/panama/views/panama-signup-view';

export const metadata: Metadata = { title: 'Vendor sign up', robots: { index: false } };

/** /vendor-signup/create?email=&user_id=[&tkn=] : the Panama registration steps. */
export default function VendorCreatePage() {
  return (
    <Suspense fallback={<LoaderOverlay />}>
      <PanamaSignupView />
    </Suspense>
  );
}
