import Link from 'next/link';
import type { CSSProperties } from 'react';
import { ROUTES } from '@/config/routes';
import { useT } from '@/i18n/i18n-provider';
import { cn } from '@/lib/cn';
import styles from './review-thank-you.module.css';

/** Little stars drifting up behind the card: position (%), size (px) and delay (s). */
const FLOATING_STARS = [
  { left: 10, top: 70, size: 12, delay: 0 },
  { left: 25, top: 80, size: 20, delay: 0.5 },
  { left: 50, top: 75, size: 14, delay: 1 },
  { left: 70, top: 80, size: 18, delay: 1.5 },
  { left: 85, top: 70, size: 12, delay: 0.8 },
  { left: 40, top: 85, size: 10, delay: 2 },
];

/** Shown after the review is saved. */
export function ReviewThankYou() {
  const t = useT();
  return (
    <div className="flex min-h-[80vh] items-center justify-center bg-[radial-gradient(ellipse_at_center,#fff8f0_0%,#fff_70%)] px-4 text-center">
      <div
        className={cn(
          styles.card,
          'relative w-full max-w-[480px] overflow-hidden rounded-3xl bg-white px-12 pt-14 pb-12 shadow-[0_8px_40px_rgba(245,131,20,0.18),0_2px_12px_rgba(0,0,0,0.08)] max-sm:px-6',
        )}
      >
        <div className="mb-6 flex justify-center gap-2" aria-hidden>
          {Array.from({ length: 5 }, (_, i) => (
            <span key={i} className={cn(styles.star, 'text-[32px] text-[#f58314]')} style={{ '--i': i } as CSSProperties}>
              ★
            </span>
          ))}
        </div>
        <svg viewBox="0 0 52 52" className="mx-auto mb-6 size-[90px]" aria-hidden>
          <circle className={styles.circle} cx="26" cy="26" r="25" fill="none" stroke="#f58314" strokeWidth="2" />
          <path className={styles.tick} d="M14 27l8 8 16-16" fill="none" stroke="#f58314" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <h2 className={cn(styles.title, 'mb-3 text-[28px] font-bold text-[#222]')} aria-live="polite">
          {t('Thanks for your review!')}
        </h2>
        <p className="mb-8 text-[15px] leading-[1.6] text-[#777]">{t('Your feedback helps millions of shoppers make better decisions.')}</p>
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
          {FLOATING_STARS.map((star, i) => (
            <span
              key={i}
              className={cn(styles.floating, 'absolute text-[#f58314]')}
              style={{ left: `${star.left}%`, top: `${star.top}%`, fontSize: star.size, animationDelay: `${star.delay}s` }}
            >
              ★
            </span>
          ))}
        </div>
        <Link
          href={ROUTES.home}
          className="relative z-[1] inline-block rounded-full bg-[linear-gradient(135deg,#f58314,#e06b00)] px-10 py-3 text-base font-bold text-white shadow-[0_4px_20px_rgba(245,131,20,0.45)] transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:text-white hover:no-underline hover:shadow-[0_8px_28px_rgba(245,131,20,0.6)]"
        >
          {t('Continue Shopping')}
        </Link>
      </div>
    </div>
  );
}
