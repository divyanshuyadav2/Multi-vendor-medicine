'use client';

import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Download, Printer } from 'lucide-react';
import { ROUTES } from '@/config/routes';
import { useI18n } from '@/i18n/i18n-provider';
import { AGREEMENT_CONTENT, AGREEMENT_PDF } from './content';

const button =
  'inline-flex cursor-pointer items-center gap-2 rounded-[2.5px] px-4 py-2 text-sm font-semibold transition-colors hover:no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-orange';

/**
 * /vendor-signup/agreement: the agreement the vendor accepts on the first
 * sign-up step, readable on screen, printable, and downloadable as a PDF.
 */
export function AgreementView() {
  const { t, language } = useI18n();
  const router = useRouter();
  const content = AGREEMENT_CONTENT[language];
  // Opened in a new tab from the sign-up form: close it there; otherwise go back.
  const back = () => (window.opener ? window.close() : window.history.length > 1 ? router.back() : router.push(ROUTES.vendorSignUp));

  return (
    <div className="mx-auto w-full max-w-[1040px] px-[15px] pt-5 pb-14 text-text print:max-w-none print:p-0">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <button type="button" onClick={back} className={`${button} -ml-2 px-2 text-brand-navy hover:text-brand-orange`}>
          <ArrowLeft className="size-4" aria-hidden />
          {t('Back to sign-up')}
        </button>
        <div className="flex gap-2.5">
          <button type="button" onClick={() => window.print()} className={`${button} border border-brand-orange text-brand-orange hover:bg-[#fff3e6]`}>
            <Printer className="size-4" aria-hidden />
            {t('Print')}
          </button>
          <a href={AGREEMENT_PDF[language]} download className={`${button} bg-brand-orange text-white hover:bg-brand-orange-dark hover:text-white`}>
            <Download className="size-4" aria-hidden />
            {t('Download PDF')}
          </a>
        </div>
      </div>

      <div className="mt-4 text-center print:mt-0">
        <Image
          src="/images/curemedz-logo.png"
          alt="Pantheia"
          width={254}
          height={123}
          loading="eager"
          className="mr-[6%] inline-block h-auto w-[180px] sm:w-[220px]"
        />
      </div>

      <header className="mt-4 bg-brand-navy px-5 py-5 sm:px-7 print:mt-2">
        <h1 className="text-[21px] leading-7 font-semibold tracking-[0.5px] text-white sm:text-[25px] sm:leading-8">{content.title}</h1>
        <p className="mt-1 text-[13px] text-white/75">{content.updated}</p>
      </header>

      <div className="border border-t-0 border-line-soft lg:grid lg:grid-cols-[230px_1fr] print:block print:border-0">
        <nav aria-label={t('Contents')} className="border-b border-line-soft bg-[#fafafa] p-5 lg:border-r lg:border-b-0 print:hidden">
          <p className="mb-2 text-xs font-semibold tracking-[1px] text-body uppercase">{t('Contents')}</p>
          <ol className="grid gap-x-6 gap-y-1 text-[13px] sm:grid-cols-2 lg:sticky lg:top-5 lg:grid-cols-1">
            {content.sections.map((section, i) => (
              <li key={section.id}>
                <a href={`#${section.id}`} className="flex gap-2 rounded px-1.5 py-1 text-text hover:bg-[#fff3e6] hover:text-brand-orange hover:no-underline">
                  <span className="w-5 shrink-0 text-right font-semibold text-brand-orange">{i + 1}.</span>
                  {section.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <article className="min-w-0 p-5 text-[15px] leading-[1.7] sm:p-7 print:p-0 print:pt-4">
          <p className="rounded-[5px] border-l-4 border-brand-orange bg-[#fff8f0] px-4 py-3 text-[15px] print:bg-transparent">{content.intro}</p>

          <ol className="mt-6 space-y-7">
            {content.sections.map((section, i) => (
              <li key={section.id} id={section.id} className="scroll-mt-5 break-inside-avoid">
                <h2 className="flex items-center gap-3 text-[17px] leading-6 font-semibold text-ink">
                  <span className="grid size-7 shrink-0 place-items-center rounded-full bg-brand-navy text-[13px] text-white print:border print:border-brand-navy print:bg-transparent print:text-brand-navy">
                    {i + 1}
                  </span>
                  {section.title}
                </h2>
                <div className="mt-2 space-y-2 pl-10 text-body">
                  {section.paragraphs.map((paragraph) => (
                    <p key={paragraph}>{paragraph}</p>
                  ))}
                  {section.points && (
                    <ul className="space-y-1.5 pt-1">
                      {section.points.map((point) => (
                        <li
                          key={point}
                          className="relative pl-5 before:absolute before:top-[0.7em] before:left-0 before:size-1.5 before:rounded-full before:bg-brand-orange"
                        >
                          {point}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </li>
            ))}
          </ol>

          <p className="mt-8 border-t border-line-soft pt-5 text-sm text-body">{content.closing}</p>
        </article>
      </div>
    </div>
  );
}
