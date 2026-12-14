import { Suspense } from 'react';
import type { Metadata } from 'next';
import { EmailSignupView } from '@/features/vendor/views/email-signup-view';

export const metadata: Metadata = { title: 'Pharmacy partner sign up' };

/** /vendor-signup: e-mail entry of the vendor registration. */
export default function VendorSignUpPage() {
  return (
    <Suspense>
      <EmailSignupView />
    </Suspense>
  );
}
