import type { Metadata } from 'next';
import { AddPaymentMethodView } from '@/features/account/views/add-payment-method-view';

export const metadata: Metadata = { title: 'Add Card', robots: { index: false } };

/** /myaccount/add-payment-method */
export default function Page() {
  return <AddPaymentMethodView />;
}
