'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { RotateCw } from 'lucide-react';
import { ROUTES } from '@/config/routes';
import { useT } from '@/i18n/i18n-provider';

/** Shown when a page crashes while rendering: try again, or go home (the header and footer stay). */
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  const t = useT();
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <main className="mx-auto max-w-[640px] px-[15px] py-20 text-center">
      <h1 className="text-2xl font-semibold text-ink">{t('Something went wrong')}</h1>
      <p className="mt-3 text-body">{t('Sorry, this page could not be shown. Please try again in a moment.')}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={() => retry()}
          className="inline-flex cursor-pointer items-center gap-2 rounded bg-linear-to-t from-brand-orange-dark to-brand-orange-light px-5 py-2.5 font-semibold text-white"
        >
          <RotateCw className="size-4" aria-hidden />
          {t('Try again')}
        </button>
        <Link href={ROUTES.home} className="inline-flex items-center rounded border border-[#d5d9d9] px-5 py-2.5 font-semibold text-ink hover:no-underline">
          {t('Go to home page')}
        </Link>
      </div>
    </main>
  );
}
