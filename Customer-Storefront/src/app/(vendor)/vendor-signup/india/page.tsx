import { Suspense } from 'react';
import type { Metadata } from 'next';
import { IndiaSignupView } from '@/features/vendor/india/views/india-signup-view';
import { LoaderOverlay } from '@/components/ui/loader-overlay';

export const metadata: Metadata = { title: 'Vendor sign up', robots: { index: false } };

/** /vendor-signup/india?email=&user_id=[&tkn=] : the India registration steps. */
export default function VendorIndiaPage() {
  return (
    <Suspense fallback={<LoaderOverlay />}>
      <IndiaSignupView />
    </Suspense>
  );
}
