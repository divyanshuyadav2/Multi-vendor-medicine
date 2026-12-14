import { Suspense } from 'react';
import type { Metadata } from 'next';
import { DetailSkeleton } from '@/features/shopping-lists/views/list-detail-view';
import { SharedListView } from '@/features/shopping-lists/views/shared-list-view';
import { safeDecode } from '@/lib/format';

export const metadata: Metadata = { title: 'Shared Shopping List', robots: { index: false } };

async function Content({ params }: Pick<PageProps<'/shared-shopping-list/[id]/[name]'>, 'params'>) {
  const { id, name } = await params;
  return <SharedListView key={id} listId={Number(id)} sharedBy={safeDecode(name)} />;
}

/** /shared-shopping-list/:id/:name, from a shared link (signed-in only, as in Angular). */
export default function Page({ params }: PageProps<'/shared-shopping-list/[id]/[name]'>) {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <Content params={params} />
    </Suspense>
  );
}
