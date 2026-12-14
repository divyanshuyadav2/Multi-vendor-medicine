import { Suspense } from 'react';
import type { Metadata } from 'next';
import { getProductMeta } from '@/features/product/server';
import { ProductSkeleton, ProductView } from '@/features/product/views/product-view';
import { getServerLanguage } from '@/i18n/server';
import { safeDecode } from '@/lib/format';

export async function generateMetadata({ params }: PageProps<'/product/[slug]'>): Promise<Metadata> {
  const [{ slug }, language] = await Promise.all([params, getServerLanguage()]);
  const meta = await getProductMeta(safeDecode(slug), language);
  if (!meta) return { title: 'Medicine' };
  return {
    title: meta.title,
    description: meta.description,
    keywords: meta.keywords,
    openGraph: { title: meta.title, description: meta.description, images: meta.image ? [meta.image] : undefined },
  };
}

async function ProductContent({ params }: Pick<PageProps<'/product/[slug]'>, 'params'>) {
  const { slug } = await params;
  return <ProductView key={slug} slug={safeDecode(slug)} />;
}

/** /product/:slug, e.g. /product/11-sapphire-pendant */
export default function ProductPage({ params }: PageProps<'/product/[slug]'>) {
  return (
    <Suspense fallback={<ProductSkeleton />}>
      <ProductContent params={params} />
    </Suspense>
  );
}
