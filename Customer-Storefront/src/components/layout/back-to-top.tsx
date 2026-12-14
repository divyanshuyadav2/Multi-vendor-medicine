'use client';

import { useEffect, useState } from 'react';
import { ArrowUp } from 'lucide-react';
import { useT } from '@/i18n/i18n-provider';
import { cn } from '@/lib/cn';

const SHOW_AFTER_PX = 600;

/** Floating "back to top" button (Angular: TapToTopComponent). */
export function BackToTop() {
  const t = useT();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > SHOW_AFTER_PX);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <button
      type="button"
      aria-label={t('Back to top')}
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      tabIndex={visible ? 0 : -1}
      aria-hidden={!visible}
      className={cn(
        'fixed right-5 bottom-5 z-30 grid size-11 cursor-pointer place-items-center rounded-full bg-brand-orange text-white shadow-lg transition-all duration-300',
        // Sit above a page's sticky phone bar (marked data-sticky-bar) instead of covering its buttons.
        'max-md:[body:has([data-sticky-bar])_&]:bottom-24',
        visible ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-4 opacity-0',
      )}
    >
      <ArrowUp className="size-5" aria-hidden />
    </button>
  );
}
