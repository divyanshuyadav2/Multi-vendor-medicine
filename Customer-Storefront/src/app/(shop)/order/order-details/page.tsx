import { Suspense } from 'react';
import type { Metadata } from 'next';
import { OrderDetailView } from '@/features/orders/views/order-detail-view';

export const metadata: Metadata = { title: 'Order Details', robots: { index: false } };

async function Content({ searchParams }: Pick<PageProps<'/order/order-details'>, 'searchParams'>) {
  const params = await searchParams;
  const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? '';
  const orderId = first(params.order_id);
  const itemId = Number(first(params.item_id)) || null;
  return <OrderDetailView key={orderId} orderId={orderId} itemId={itemId} />;
}

/** /order/order-details?order_id=&item_id= (signed-in only, see proxy). */
export default function Page({ searchParams }: PageProps<'/order/order-details'>) {
  return (
    <Suspense>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}
