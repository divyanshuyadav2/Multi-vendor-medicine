'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useT } from '@/i18n/i18n-provider';
import { cn } from '@/lib/cn';

/** Static promo banners (1680x320), same as Angular. Move to the CMS when the API supports it. */
const SLIDES = [
  { src: '/images/banners/banner-1.svg', alt: 'Genuine medicines from licensed pharmacies, delivered to your home' },
  { src: '/images/banners/banner-2.svg', alt: 'Search by medicine name, salt or brand' },
  { src: '/images/banners/banner-3.svg', alt: 'Never run out of your medicines with recurring orders' },
];

const AUTOPLAY_MS = 2500;

/**
 * Auto-playing, looping banner carousel (Angular: HomeBannerComponent / Swiper,
 * 2.5s). Pauses while hovered or focused, and stays still for reduced motion.
 */
export function HeroBanner() {
  const t = useT();
  const [index, setIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const count = SLIDES.length;

  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (hovered || reducedMotion) return;
    const timer = window.setInterval(() => setIndex((i) => (i + 1) % count), AUTOPLAY_MS);
    return () => window.clearInterval(timer);
  }, [hovered, count]);

  const go = (next: number) => setIndex((next + count) % count);
  // Swiper look from Angular: white 47x104 tabs, shown on hover, hidden at ≤480px.
  const arrowClassName =
    'absolute top-1/2 z-10 grid h-[104px] w-[47px] -translate-y-1/2 cursor-pointer place-items-center bg-white/98 text-black opacity-0 shadow-[0_1px_5px_0_rgb(0_0_0/11%)] transition-opacity duration-100 ease-in group-hover:opacity-100 focus-visible:opacity-100 max-[480px]:hidden';

  return (
    <section
      aria-roledescription="carousel"
      aria-label={t('Promotions')}
      className="group relative overflow-hidden"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setHovered(true)}
      onBlur={() => setHovered(false)}
    >
      <div className="flex transition-transform duration-500 ease-out motion-reduce:transition-none" style={{ transform: `translateX(-${index * 100}%)` }}>
        {SLIDES.map((slide, i) => (
          <div
            key={slide.src}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} / ${count}`}
            aria-hidden={i !== index}
            className="relative aspect-[1680/320] w-full shrink-0"
          >
            <Image
              src={slide.src}
              alt={t(slide.alt)}
              fill
              loading={i === 0 ? 'eager' : undefined}
              fetchPriority={i === 0 ? 'high' : undefined}
              sizes="100vw"
              className="object-cover"
            />
          </div>
        ))}
      </div>

      <button type="button" onClick={() => go(index - 1)} aria-label={t('Previous slide')} className={cn(arrowClassName, 'left-2.5 rounded-r')}>
        <ChevronLeft className="size-[25px]" strokeWidth={3} aria-hidden />
      </button>
      <button type="button" onClick={() => go(index + 1)} aria-label={t('Next slide')} className={cn(arrowClassName, 'right-2.5 rounded-r')}>
        <ChevronRight className="size-[25px]" strokeWidth={3} aria-hidden />
      </button>

      <div className="absolute inset-x-0 bottom-[13px] z-10 flex justify-center">
        {SLIDES.map((slide, i) => (
          <button
            key={slide.src}
            type="button"
            onClick={() => go(i)}
            aria-label={`${t('Go to slide')} ${i + 1}`}
            aria-current={i === index}
            className={cn('mx-1 size-2 cursor-pointer rounded-full', i === index ? 'bg-[#007aff]' : 'bg-black/20')}
          />
        ))}
      </div>
    </section>
  );
}
