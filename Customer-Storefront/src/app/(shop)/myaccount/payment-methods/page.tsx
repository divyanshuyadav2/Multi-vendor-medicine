import type { Metadata } from 'next';
import { PaymentMethodsView } from '@/features/account/views/payment-methods-view';

export const metadata: Metadata = { title: 'Payment Methods', robots: { index: false } };

/** /myaccount/payment-methods */
export default function Page() {
  return <PaymentMethodsView />;
}
