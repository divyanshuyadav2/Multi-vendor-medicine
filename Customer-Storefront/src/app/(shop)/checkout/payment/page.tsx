import { Suspense } from 'react';
import type { Metadata } from 'next';
import { CheckoutView } from '@/features/checkout/views/checkout-view';

export const metadata: Metadata = { title: 'Checkout', robots: { index: false } };

/** Angular routed /checkout/payment to the same one-page checkout. */
export default function CheckoutPaymentPage() {
  return (
    <Suspense>
      <CheckoutView />
    </Suspense>
  );
}
