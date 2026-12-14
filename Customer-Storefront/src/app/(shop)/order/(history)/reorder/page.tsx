import type { Metadata } from 'next';
import { ReorderView } from '@/features/orders/views/reorder-view';

export const metadata: Metadata = { title: 'Reorders', robots: { index: false } };

/** /order/reorder */
export default function Page() {
  return <ReorderView />;
}
