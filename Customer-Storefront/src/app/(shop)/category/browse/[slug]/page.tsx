import { Suspense } from 'react';
import type { Metadata } from 'next';
import { ListingPageSkeleton } from '@/features/catalog/components/listing-page-skeleton';
import { BrowseView } from '@/features/catalog/views/browse-view';
import { safeDecode } from '@/lib/format';

export const metadata: Metadata = { title: 'See More' };

type Props = PageProps<'/category/browse/[slug]'>;

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

async function BrowseContent({ params, searchParams }: Props) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const categorySlug = first(query.s) || safeDecode(slug);
  const railKey = first(query.key) || 'new_releases';
  return <BrowseView key={`${categorySlug}/${railKey}`} slug={categorySlug} railKey={railKey} />;
}

/** /category/browse/:slug?key=top_rated — "See More" for one rail. `s` overrides the slug, as in Angular. */
export default function BrowsePage(props: Props) {
  return (
    <Suspense fallback={<ListingPageSkeleton />}>
      <BrowseContent {...props} />
    </Suspense>
  );
}
