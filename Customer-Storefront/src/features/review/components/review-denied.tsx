'use client';

import { X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { ROUTES } from '@/config/routes';
import { useT } from '@/i18n/i18n-provider';

/** Shown when the shopper hasn't bought and received the product. */
export function ReviewDenied() {
  const t = useT();
  const router = useRouter();
  // Back to the previous page; home when the page was opened directly.
  const close = () => (window.history.length > 1 ? router.back() : router.push(ROUTES.home));

  return (
    <section className="relative mt-2 mr-2 grid min-h-[300px] place-items-center overflow-hidden bg-white py-32 text-center shadow-[0_1px_3px_-1px_rgb(0_0_0/40%)]">
      <button
        type="button"
        onClick={close}
        title={t('Close')}
        aria-label={t('Close')}
        className="absolute top-4 right-4 inline-flex size-9 cursor-pointer items-center justify-center rounded-full border border-[#e2e2e2] bg-white text-[#555] shadow-[0_1px_3px_rgba(0,0,0,0.08)] transition duration-150 hover:rotate-90 hover:border-brand-orange hover:bg-[#fff3e6] hover:text-brand-orange focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-orange"
      >
        <X className="size-4" strokeWidth={2.5} aria-hidden />
      </button>
      <div>
        {/* "Not allowed" sign */}
        <svg viewBox="0 0 60 60" className="mx-auto size-[250px] fill-brand-orange max-[480px]:size-[150px]" aria-hidden>
          <path d="M27.852,0C19.905,0,12.743,3.363,7.664,8.72C7.628,8.751,7.583,8.762,7.549,8.796C7.495,8.85,7.476,8.922,7.426,8.98C2.833,13.949,0,20.568,0,27.852c0,15.357,12.493,27.851,27.851,27.851c15.356,0,27.851-12.494,27.851-27.851C55.703,12.494,43.208,0,27.852,0z M4.489,27.851c0-5.315,1.805-10.207,4.806-14.138l32.691,32.694c-3.93,3.001-8.819,4.806-14.135,4.806C14.969,51.213,4.489,40.732,4.489,27.851z M45.282,43.352l-32.933-32.93c4.13-3.678,9.551-5.934,15.503-5.934c12.881,0,23.362,10.48,23.362,23.363C51.213,33.803,48.958,39.225,45.282,43.352z" />
        </svg>
        <div className="mx-auto max-w-[560px] px-4">
          <h2 className="mt-[26px] mb-3 text-[32px] leading-[1.2] font-bold text-brand-orange max-[480px]:mt-4 max-[480px]:mb-2 max-[480px]:text-2xl">
            {t('Sorry!')}
          </h2>
          <p className="text-base leading-[1.6] text-[#555] max-[480px]:text-sm">
            {t(
              'To ensure authentic and reliable reviews, you may only submit Customer Reviews for products you have purchased and received, and Vendor Feedback for vendors you have purchased from.',
            )}
          </p>
        </div>
      </div>
    </section>
  );
}
