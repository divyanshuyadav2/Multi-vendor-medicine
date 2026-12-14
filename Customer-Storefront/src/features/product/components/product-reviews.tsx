'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ROUTES } from '@/config/routes';
import { storageImageUrl } from '@/features/products/utils';
import { useI18n } from '@/i18n/i18n-provider';
import { cn } from '@/lib/cn';
import { titleCase } from '@/lib/format';
import type { ProductDetails, ProductReview } from '../types';

const LEVELS = [5, 4, 3, 2, 1];
const AVATAR_FALLBACK = '/images/icons/profile_image.jpg';
export const REVIEWS_ID = 'customer-reviews';

/** Percentage of reviews per star level, from `{"5 star": 80, ...}`. */
function breakdown(product: ProductDetails) {
  return LEVELS.map((level) => ({ level, percent: Number(product.all_average_rating?.[`${level} star`] ?? 0) }));
}

/** Five ★ glyphs, whole stars filled (Angular: .rev-stars). */
export function GlyphStars({ value, className }: { value: number; className?: string }) {
  return (
    <span role="img" aria-label={`${Math.floor(value)} / 5`} className={cn('flex gap-[2px] text-[18px] leading-none', className)}>
      {[1, 2, 3, 4, 5].map((star) => (
        <span key={star} aria-hidden className={value >= star ? 'text-[#f58314]' : 'text-[#ddd]'}>
          &#9733;
        </span>
      ))}
    </span>
  );
}

/** Hover/click popup on the rating line; a row filters the review list. */
export function RatingPopup({ product, onSelect }: { product: ProductDetails; onSelect: (level: number | null) => void }) {
  const { t } = useI18n();
  const average = Number(product.avg_rating ?? 0);
  return (
    <div className="absolute top-[calc(100%+8px)] left-0 z-[200] min-w-[260px] rounded-[12px] border border-[#e0e0e0] bg-white p-5 shadow-[0_8px_32px_rgba(0,0,0,0.14)]">
      <div className="mb-4 flex items-center gap-2 border-b border-[#f0f0f0] pb-3">
        <span className="text-[28px] leading-none font-bold text-[#222]">{product.avg_rating || 0}</span>
        <GlyphStars value={average} />
        <span className="ml-1 text-[12px] text-[#888]">
          {product.total_reviews || 0} {t('ratings')}
        </span>
      </div>
      {breakdown(product).map(({ level, percent }) => (
        <button
          key={level}
          type="button"
          onClick={() => onSelect(level)}
          className="group flex w-full cursor-pointer items-center gap-2 rounded-[6px] px-1.5 py-[5px] transition-colors hover:bg-[#fff8f0]"
        >
          <span className="w-11 shrink-0 text-left text-[12px] text-[#555] group-hover:text-[#f58314]">
            {level} {t('Star')}
          </span>
          <span className="flex h-2 flex-1 overflow-hidden rounded-[4px] bg-[#f0f0f0]">
            <span className="rounded-[4px] bg-[#f58314] transition-[width] duration-400" style={{ width: `${percent}%` }} />
          </span>
          <span className="w-8 shrink-0 text-right text-[12px] text-[#888]">{percent}%</span>
        </button>
      ))}
      <button
        type="button"
        onClick={() => onSelect(null)}
        className="mt-3.5 block w-full cursor-pointer border-t border-[#f0f0f0] pt-3 text-center text-[13px] text-[#346186] hover:underline"
      >
        {t('See all customer reviews')}
      </button>
    </div>
  );
}

function ReviewCard({ review }: { review: ProductReview }) {
  const { t, language } = useI18n();
  // Reviews signed off as "Anonymous" must not reveal the reviewer's name or photo.
  const anonymous = review.username?.trim().toLowerCase() === 'anonymous';
  const name = anonymous ? t('Anonymous') : review.username || review.first_name || t('Customer');
  const avatar = (!anonymous && storageImageUrl(review.image_name, review.dir_name)) || AVATAR_FALLBACK;
  const [failed, setFailed] = useState(false);
  const date = new Date(review.created_at.replace(' ', 'T'));
  return (
    <article className="mb-4 rounded-[10px] border border-[#ebebeb] bg-white p-5 transition-shadow hover:shadow-[0_4px_16px_rgba(0,0,0,0.08)]">
      <div className="mb-3 flex items-center gap-3">
        <span className="block size-11 shrink-0 overflow-hidden rounded-full border-2 border-[#f0f0f0]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={failed ? AVATAR_FALLBACK : avatar} alt="" className="size-full object-cover" onError={() => setFailed(true)} />
        </span>
        <div className="flex flex-col">
          <span className="text-[14px] font-semibold text-[#222]">{titleCase(name)}</span>
          {!Number.isNaN(date.getTime()) && (
            <span className="mt-0.5 text-[12px] text-[#999]">{date.toLocaleDateString(language === 'es' ? 'es-PA' : 'en-US', { dateStyle: 'medium' })}</span>
          )}
        </div>
      </div>
      <div className="mb-2 flex items-center gap-2.5">
        <GlyphStars value={Number(review.rating)} />
        {review.title && <h3 className="text-[14px] font-semibold text-[#222]">{review.title}</h3>}
      </div>
      {review.review && <p className="mb-3 pb-[15px] text-[14px] leading-[1.6] text-[#444]">{review.review}</p>}
      {!!review.feature_rating?.length && (
        <ul className="mb-3 flex flex-wrap gap-2.5 rounded-[8px] border border-[#f0f0f0] bg-[#fafafa] px-3 py-2.5">
          {review.feature_rating.map((feature, i) => (
            <li key={`${i}-${feature.name}`} className="flex items-center gap-2">
              <span className="text-[12px] font-medium text-[#555]">{feature.name}</span>
              <GlyphStars value={feature.rating} className="text-[14px]" />
            </li>
          ))}
        </ul>
      )}
      {!!review.image?.length && (
        <ul className="mt-1 flex flex-wrap gap-2">
          {review.image.map((url, i) => (
            <li key={`${i}-${url}`}>
              <a href={url} target="_blank" rel="noopener noreferrer" className="block">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={url}
                  alt={t('Review photo')}
                  className="size-[72px] rounded-[6px] border border-[#e0e0e0] object-cover transition-[transform,box-shadow] duration-200 hover:scale-[1.06] hover:shadow-[0_4px_12px_rgba(0,0,0,0.15)]"
                />
              </a>
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}

const starText = 'text-[11px] font-bold text-[#107ebb]';
const boxClass = 'rounded-[3px] border border-[#e2e2e2] p-[15px]';
const greyButton =
  'block w-full cursor-pointer rounded-[1.25px] bg-[#ebebeb] px-[15px] py-2.5 text-center text-[12px] leading-5 font-semibold text-[#5d5d5d] shadow-[0_2px_5px_0_rgba(0,0,0,0.16),0_2px_10px_0_rgba(0,0,0,0.12)] transition-shadow hover:shadow-[0_5px_11px_0_rgba(0,0,0,0.18),0_4px_15px_0_rgba(0,0,0,0.15)]';

/** "Customer Reviews": review list with a star filter, and the summary box. */
export function ProductReviews({ product, level, onLevel }: { product: ProductDetails; level: number | null; onLevel: (level: number | null) => void }) {
  const { t } = useI18n();
  const reviews = useMemo(() => {
    const list = [...(product.user_reviews ?? [])].sort((a, b) => b.created_at.localeCompare(a.created_at));
    return level === null ? list : list.filter((review) => Math.floor(Number(review.rating)) === level);
  }, [product.user_reviews, level]);
  const features = Array.isArray(product.feature_reviews) ? [] : Object.entries(product.feature_reviews ?? {});
  const average = Number(product.avg_rating ?? 0);

  return (
    <section aria-labelledby={REVIEWS_ID} className="scroll-mt-24 max-[769px]:scroll-mt-40">
      <h2 id={REVIEWS_ID} className="mt-[15px] mb-4 scroll-mt-24 text-[20px] leading-6 max-[769px]:scroll-mt-40">
        <strong>{t('Customer Reviews')}</strong>
        {level !== null && (
          <span className="ml-3 inline-flex items-center gap-1.5 rounded-full border border-[#f5831455] bg-[#fff3e0] px-2.5 py-0.5 align-middle text-[13px] font-semibold text-[#f58314]">
            {level}★
            <button
              type="button"
              onClick={() => onLevel(null)}
              aria-label={t('Clear filter')}
              className="cursor-pointer text-[11px] font-bold hover:text-[#c0600a]"
            >
              ✕
            </button>
          </span>
        )}
      </h2>
      <div className="-mx-[15px] flex flex-wrap">
        <div className="w-full px-[15px] md:max-lg:w-7/12 lg:w-3/4">
          <div className={boxClass}>
            <h3 className="mb-3 text-[16px] leading-5">
              <strong>{t('Frequent Mentions')}</strong>
            </h3>
            <div className="mt-[15px]">
              {reviews.map((review, i) => (
                <ReviewCard key={`${review.user_id}-${review.created_at}-${i}`} review={review} />
              ))}
              {!reviews.length && (
                <p className="mb-3 py-8 text-center text-[14px] leading-[22px] text-[#999]">{t('No reviews yet. Be the first to review!')}</p>
              )}
            </div>
          </div>
        </div>

        {/* Phones: the summary comes first; tablets: beside the reviews. */}
        <div className="w-full px-[15px] max-md:order-first max-md:mb-4 md:max-lg:w-5/12 lg:w-1/4">
          <div className={boxClass}>
            <GlyphStars value={average} />
            <p className="mb-4 inline-block text-[20px] leading-6">{product.avg_rating || 0}/5</p>
            <span className="block text-[12px]">
              {product.total_reviews || 0} {t('customer ratings')}
            </span>
            {breakdown(product).map(({ level: value, percent }) => (
              <button
                key={value}
                type="button"
                onClick={() => onLevel(level === value ? null : value)}
                disabled={percent === 0}
                aria-pressed={level === value}
                className="-mx-[15px] mt-2.5 flex w-[calc(100%+30px)] cursor-pointer flex-wrap text-left text-[14px] leading-5 disabled:cursor-default max-lg:mx-0 max-lg:w-full max-lg:flex-nowrap max-lg:items-center max-lg:gap-2"
              >
                <span className="w-full px-[15px] max-lg:w-14 max-lg:shrink-0 max-lg:px-0 lg:w-1/4">
                  <span className={starText}>
                    {value} {t('Star')}
                  </span>
                </span>
                <span className="w-full pr-[15px] max-lg:min-w-0 max-lg:flex-1 max-lg:pr-0 lg:w-7/12">
                  {/* Angular: Bootstrap .progress */}
                  <span className="flex h-[15px] overflow-hidden rounded-[2.5px] bg-[#e2e2e2]">
                    <span className="bg-[#f07906]" style={{ width: `${percent}%` }} />
                  </span>
                </span>
                <span className="w-full pr-[15px] text-center max-lg:w-10 max-lg:shrink-0 max-lg:pr-0 max-lg:text-right lg:w-1/6">
                  <span className={starText}>{percent}%</span>
                </span>
              </button>
            ))}
            {features.length > 0 && (
              <div className="mt-[15px]">
                <h3 className="text-[16px] leading-5">
                  <strong>{t('By Features')}</strong>
                </h3>
                {features.map(([name, rating]) => (
                  <div key={name} className="mt-2.5 flex items-center justify-between">
                    <span className="text-[12px] font-bold">{name}</span>
                    <GlyphStars value={Number(rating)} />
                  </div>
                ))}
              </div>
            )}
            <div className="mt-[15px]">
              <Link href={ROUTES.writeReview(product.product_id)} className={greyButton}>
                {t('Write a Customer Review')}
              </Link>
              {/* Angular's button has no action; kept for the look. */}
              <button type="button" aria-disabled="true" className={cn(greyButton, 'mt-[15px] cursor-default')}>
                {t('Write a Vendor Feedback')}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
