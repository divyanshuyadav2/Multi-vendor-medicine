'use client';

import { useT } from '@/i18n/i18n-provider';

/** Full-screen loader: navy ring + "Loading..." over a white veil. */
export function LoaderOverlay() {
  const t = useT();
  return (
    <div role="status" className="fixed inset-0 z-[99999] bg-white/75">
      <div className="absolute top-1/2 left-1/2 size-12 -translate-1/2 animate-spin rounded-full border-4 border-brand-navy border-r-transparent" />
      <div className="absolute top-[60%] left-1/2 -translate-x-1/2 -translate-y-[60%] text-sm text-brand-navy">{t('Loading...')}</div>
    </div>
  );
}
