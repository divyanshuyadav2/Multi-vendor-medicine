'use client';

import { RotateCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useT } from '@/i18n/i18n-provider';
import { errorMessage } from '@/lib/api/types';
import { HOME_RAILS } from '../api';
import { HeroBanner } from '../components/hero-banner';
import { NewsletterSection } from '../components/newsletter-section';
import { ProductRail, ProductRailSkeleton } from '@/features/products/components/product-rail';
import { useHomeProducts } from '../hooks';

/** Home page (Angular: HomeComponent). */
export function HomeView() {
  return (
    <>
      <h1 className="sr-only">CureMedz</h1>
      <HeroBanner />
      <HomeRails />
      <NewsletterSection />
    </>
  );
}

function HomeRails() {
  const t = useT();
  const { data, isPending, isError, error, refetch, isFetching } = useHomeProducts();

  if (isPending) {
    return (
      <div role="status" aria-label={t('Loading...')}>
        <ProductRailSkeleton />
        <ProductRailSkeleton />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="mt-12 bs-container text-center">
        <p className="text-body">{errorMessage(error)}</p>
        <Button variant="navy" className="mt-4" loading={isFetching} onClick={() => void refetch()}>
          <RotateCw className="size-4" aria-hidden />
          {t('Try again')}
        </Button>
      </div>
    );
  }

  const rails = HOME_RAILS.filter((rail) => data[rail.key]?.length);
  if (!rails.length) {
    return <p className="mt-12 bs-container text-center text-body">{t('No products available near your location yet.')}</p>;
  }

  return rails.map((rail, index) => (
    <ProductRail
      key={rail.key}
      title={t(rail.title)}
      seeMoreKey={rail.seeMoreKey}
      products={data[rail.key] ?? []}
      bestSeller={rail.bestSeller}
      priority={index === 0}
    />
  ));
}
