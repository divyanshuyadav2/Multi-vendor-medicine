'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import DOMPurify from 'dompurify';
import { Spinner } from '@/components/ui/spinner';
import { ROUTES } from '@/config/routes';
import { useT } from '@/i18n/i18n-provider';
import { errorMessage } from '@/lib/api/types';
import { useHydrated } from '@/lib/use-hydrated';
import { cmsPageKey } from './api';
import { useCmsPages } from './hooks';

/**
 * /cms/:page, the admin-managed pages linked under "Get to Know Us" in the
 * footer (Angular: AboutUsComponent, which showed whichever footer link was
 * clicked). Signed-in only, as the API requires.
 */
export function CmsPageView({ page }: { page: string }) {
  const t = useT();
  const hydrated = useHydrated();
  const query = useCmsPages();
  const cms = query.data?.find((item) => cmsPageKey(item) === page && String(item.is_active) === '1');
  // Content comes from the admin panel: strip scripts and event handlers before showing it.
  const html = useMemo(() => (cms ? DOMPurify.sanitize(cms.content, { USE_PROFILES: { html: true } }) : ''), [cms]);

  return (
    <section className="bs-container min-h-[500px] py-8 max-sm:py-5">
      {!hydrated || query.isPending ? (
        <div className="grid min-h-[300px] place-items-center">
          <Spinner className="size-8 text-brand-orange" />
        </div>
      ) : cms ? (
        <>
          <h1 className="mt-[30px] mb-4 bg-[#f8f8f8] px-3 py-2 text-[22px] font-medium text-[#336699] max-sm:mt-2">{cms.title}</h1>
          <div
            className="text-[15px] leading-relaxed text-body [&_a]:text-link [&_a]:underline [&_h2]:my-3 [&_h2]:text-lg [&_h2]:font-semibold [&_h3]:my-2 [&_h3]:font-semibold [&_img]:h-auto [&_img]:max-w-full [&_li]:ml-5 [&_ol]:list-decimal [&_p]:mb-3 [&_ul]:list-disc"
            dangerouslySetInnerHTML={{ __html: html }}
          />
        </>
      ) : (
        <div className="py-16 text-center">
          <p className="text-body">{query.isError ? errorMessage(query.error) : t('This page could not be found.')}</p>
          <Link href={ROUTES.home} className="mt-4 inline-block font-semibold">
            {t('Continue Shopping')}
          </Link>
        </div>
      )}
    </section>
  );
}
