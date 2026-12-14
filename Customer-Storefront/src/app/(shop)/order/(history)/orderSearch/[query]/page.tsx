import { Suspense } from 'react';
import type { Metadata } from 'next';
import { DotLoader } from '@/features/orders/components/list-controls';
import { OrderSearchView } from '@/features/orders/views/order-search-view';
import { safeDecode } from '@/lib/format';

export const metadata: Metadata = { title: 'Search Orders', robots: { index: false } };

async function Content({ params }: Pick<PageProps<'/order/orderSearch/[query]'>, 'params'>) {
  const { query } = await params;
  return <OrderSearchView keywords={safeDecode(query)} />;
}

/** /order/orderSearch/:query */
export default function Page({ params }: PageProps<'/order/orderSearch/[query]'>) {
  return (
    <Suspense fallback={<DotLoader />}>
      <Content params={params} />
    </Suspense>
  );
}
