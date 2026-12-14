import { Suspense } from 'react';
import type { Metadata } from 'next';
import { DotLoader } from '@/features/orders/components/list-controls';
import { OrdersListView } from '@/features/orders/views/orders-list-view';

export const metadata: Metadata = { title: 'Closed Orders', robots: { index: false } };

/** /order/closed-orders */
export default function Page() {
  return (
    <Suspense fallback={<DotLoader />}>
      <OrdersListView variant="closed" />
    </Suspense>
  );
}
