import { Suspense } from 'react';
import type { Metadata } from 'next';
import { ListingPageSkeleton } from '@/features/catalog/components/listing-page-skeleton';
import { SearchView } from '@/features/search/views/search-view';

export const metadata: Metadata = { title: 'Search', robots: { index: false } };

/** /search?query=…&category=<id>; filters are added as more query params. */
export default function SearchPage() {
  return (
    <Suspense fallback={<ListingPageSkeleton />}>
      <SearchView />
    </Suspense>
  );
}
