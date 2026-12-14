import { Suspense } from 'react';
import type { Metadata } from 'next';
import { DotLoader } from '@/features/orders/components/list-controls';
import { MembershipView } from '@/features/orders/membership/membership-view';

export const metadata: Metadata = { title: 'Recurring Orders', robots: { index: false } };

/** /order/membership-orders (?page=&size=) */
export default function Page() {
  return (
    <Suspense fallback={<DotLoader />}>
      <MembershipView />
    </Suspense>
  );
}
