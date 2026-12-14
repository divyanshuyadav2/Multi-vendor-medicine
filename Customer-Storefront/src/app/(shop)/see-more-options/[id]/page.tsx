import { Suspense } from 'react';
import type { Metadata } from 'next';
import { ListingPageSkeleton } from '@/features/catalog/components/listing-page-skeleton';
import { SeeMoreOptionsView } from '@/features/see-more-options/views/see-more-options-view';
import { safeDecode } from '@/lib/format';

export const metadata: Metadata = { title: 'More options' };

async function SeeMoreOptionsContent({ params }: Pick<PageProps<'/see-more-options/[id]'>, 'params'>) {
  const { id } = await params;
  return <SeeMoreOptionsView key={id} id={safeDecode(id)} />;
}

export default function SeeMoreOptionsPage({ params }: PageProps<'/see-more-options/[id]'>) {
  return (
    <Suspense fallback={<ListingPageSkeleton />}>
      <SeeMoreOptionsContent params={params} />
    </Suspense>
  );
}
