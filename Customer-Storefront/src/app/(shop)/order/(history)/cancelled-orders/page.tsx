import { Suspense } from 'react';
import type { Metadata } from 'next';
import { DotLoader } from '@/features/orders/components/list-controls';
import { OrdersListView } from '@/features/orders/views/orders-list-view';

export const metadata: Metadata = { title: 'Cancelled Orders', robots: { index: false } };

/** /order/cancelled-orders */
export default function Page() {
  return (
    <Suspense fallback={<DotLoader />}>
      <OrdersListView variant="cancelled" />
    </Suspense>
  );
}
