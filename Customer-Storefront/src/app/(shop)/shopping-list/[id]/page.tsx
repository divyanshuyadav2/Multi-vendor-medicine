import { Suspense } from 'react';
import type { Metadata } from 'next';
import { DetailSkeleton, ListDetailView } from '@/features/shopping-lists/views/list-detail-view';

export const metadata: Metadata = { title: 'Shopping List', robots: { index: false } };

async function Content({ params }: Pick<PageProps<'/shopping-list/[id]'>, 'params'>) {
  const { id } = await params;
  return <ListDetailView key={id} listId={Number(id)} />;
}

/** /shopping-list/:id (signed-in only, see proxy). */
export default function Page({ params }: PageProps<'/shopping-list/[id]'>) {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <Content params={params} />
    </Suspense>
  );
}
