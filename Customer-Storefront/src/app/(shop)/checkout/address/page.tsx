import { Suspense } from 'react';
import type { Metadata } from 'next';
import { CheckoutView } from '@/features/checkout/views/checkout-view';

export const metadata: Metadata = { title: 'Checkout', robots: { index: false } };

/** /checkout/address?product_id=&address_id=&delivery_option= (signed-in only, see proxy). */
export default function CheckoutAddressPage() {
  return (
    <Suspense>
      <CheckoutView />
    </Suspense>
  );
}
