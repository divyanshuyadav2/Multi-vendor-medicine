import { Suspense } from 'react';
import type { Metadata } from 'next';
import { CmsPageView } from '@/features/cms/cms-page-view';
import { safeDecode } from '@/lib/format';

export const metadata: Metadata = { title: 'CureMedz', robots: { index: false } };

async function Content({ params }: Pick<PageProps<'/cms/[page]'>, 'params'>) {
  const { page } = await params;
  return <CmsPageView key={page} page={safeDecode(page)} />;
}

/** /cms/:page, e.g. /cms/about_pantheia (signed-in only, see proxy). */
export default function Page({ params }: PageProps<'/cms/[page]'>) {
  return (
    <Suspense>
      <Content params={params} />
    </Suspense>
  );
}
