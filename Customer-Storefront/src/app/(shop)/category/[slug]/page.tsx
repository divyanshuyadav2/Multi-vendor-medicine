import { Suspense } from 'react';
import type { Metadata } from 'next';
import { ListingPageSkeleton } from '@/features/catalog/components/listing-page-skeleton';
import { CategoryView } from '@/features/catalog/views/category-view';
import { safeDecode, titleCase } from '@/lib/format';

export async function generateMetadata({ params }: PageProps<'/category/[slug]'>): Promise<Metadata> {
  const { slug } = await params;
  return { title: titleCase(safeDecode(slug).replace(/-/g, ' ')) };
}

async function CategoryContent({ params }: Pick<PageProps<'/category/[slug]'>, 'params'>) {
  const { slug } = await params;
  return <CategoryView key={slug} slug={safeDecode(slug)} />;
}

/** /category/:slug (Angular also sent `?s=:slug`; the path is enough). */
export default function CategoryPage({ params }: PageProps<'/category/[slug]'>) {
  return (
    <Suspense fallback={<ListingPageSkeleton />}>
      <CategoryContent params={params} />
    </Suspense>
  );
}
