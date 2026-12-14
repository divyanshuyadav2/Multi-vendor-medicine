'use client';

/* eslint-disable @next/next/no-img-element -- profile photos come from the API bucket */
import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { FieldError } from '@/components/ui/form-field';
import { Input, controlClassName } from '@/components/ui/input';
import { LoaderOverlay } from '@/components/ui/loader-overlay';
import { profileImageUrl } from '@/features/account/api';
import { useProfile } from '@/features/account/hooks';
import { useT } from '@/i18n/i18n-provider';
import { apiMessage, errorMessage } from '@/lib/api/types';
import { cn } from '@/lib/cn';
import { titleCase } from '@/lib/format';
import { notify } from '@/lib/notify';
import type { FeatureRating, ReviewPermission } from '../api';
import { ReviewDenied } from '../components/review-denied';
import { ReviewMedia } from '../components/review-media';
import { ReviewOrderCard } from '../components/review-order-card';
import { ReviewThankYou } from '../components/review-thank-you';
import { StarRatingInput } from '../components/star-rating-input';
import { useReviewPermission, useSubmitReview } from '../hooks';

const TITLE_MAX = 50;
const DESCRIPTION_MAX = 2000;
const ANONYMOUS = 'anonymous';
const PROFILE_PLACEHOLDER = '/images/account/profile_image.jpg';

const schema = z.object({
  title: z.string().min(1, 'Title field is required').max(TITLE_MAX),
  description: z.string().min(1, 'Please share some details (required)').max(DESCRIPTION_MAX),
  username: z.string(),
});
type ReviewForm = z.infer<typeof schema>;

const label = 'mb-[5px] inline-block text-base';
const section = 'border-b border-[#e2e2e2] p-[15px]';

/** /review/write-review?product_id= — write, or edit, a review of a bought product. */
export function WriteReviewView() {
  const productId = useSearchParams().get('product_id') ?? '';
  // Next keeps visited pages alive (Activity); start over on every fresh visit so a
  // second "Write a Customer Review" loads the saved review for editing, not the old thank-you screen.
  const { bfcacheId } = useRouter();
  return <WriteReview key={`${bfcacheId}:${productId}`} productId={productId} />;
}

function WriteReview({ productId }: { productId: string }) {
  const permission = useReviewPermission(productId);
  const [done, setDone] = useState(false);
  const failure = permission.error;
  useEffect(() => {
    if (failure) void notify.toast(errorMessage(failure), 'error');
  }, [failure]);

  // The form copies the saved review once, so it waits for this visit's own response.
  if (permission.isPending || !permission.isFetchedAfterMount) {
    return (
      <div className="relative min-h-[80vh]" role="status">
        <span className="absolute top-1/2 left-1/2 size-8 -translate-1/2 animate-spin rounded-full border-3 border-brand-navy border-r-transparent" />
      </div>
    );
  }
  if (!permission.data?.allowed) return <ReviewDenied />;
  if (done) return <ReviewThankYou />;
  return <ReviewFormSection productId={productId} permission={permission.data} onDone={() => setDone(true)} />;
}

function ReviewFormSection({ productId, permission, onDone }: { productId: string; permission: ReviewPermission; onDone: () => void }) {
  const t = useT();
  const { review, username, orderDetail } = permission;
  const profile = useProfile();
  const submit = useSubmitReview();
  const [rating, setRating] = useState(review?.rating ?? 0);
  const [features, setFeatures] = useState<FeatureRating[]>(permission.features);
  const [media, setMedia] = useState<string[]>(() => (Array.isArray(review?.image) ? review.image : []));
  const [avatarFailed, setAvatarFailed] = useState(false);

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<ReviewForm>({
    resolver: zodResolver(schema),
    mode: 'onTouched',
    defaultValues: { title: review?.title ?? '', description: review?.description ?? '', username: ANONYMOUS },
  });
  const [title = '', description = ''] = useWatch({ control, name: ['title', 'description'] });

  const save = (values: ReviewForm) =>
    submit.mutate(
      { ...values, rating, product_id: productId, image: media, video: [], feature_rating: features, review_id: review?.id },
      { onSuccess: onDone, onError: (error) => void notify.toast(apiMessage(error, t('Something went wrong. Please try again.')), 'error') },
    );
  // The overall rating is checked first; the field errors still show.
  const onSubmit = handleSubmit(
    (values) => (rating ? save(values) : void notify.toast(t('Please rate this product'), 'error')),
    () => {
      if (!rating) void notify.toast(t('Please rate this product'), 'error');
    },
  );

  const avatar = (!avatarFailed && profileImageUrl(profile.data)) || PROFILE_PLACEHOLDER;

  return (
    <section className="py-[60px]">
      {submit.isPending && <LoaderOverlay />}
      <div className="bs-container">
        <h1 className="mb-5 text-[17px] font-semibold">{t('Create Your Review')}</h1>
        <div className="grid items-start gap-x-[30px] lg:grid-cols-[255fr_825fr]">
          <ReviewOrderCard detail={orderDetail} />

          <form onSubmit={onSubmit} noValidate className="rounded border border-[#e2e2e2]">
            <div className={cn(section, 'flex items-center justify-between')}>
              <span className="text-base">{t('Overall Rating')}</span>
              <StarRatingInput value={rating} onChange={setRating} label={t('Overall Rating')} />
            </div>

            <div className={section}>
              <p className={label}>
                {t('Add Photo or Video')} ({t('optional')})
              </p>
              <ReviewMedia urls={media} onChange={setMedia} />
            </div>

            {features.length > 0 && (
              <div className={section}>
                <p className={label}>{t('Rate Features')}</p>
                {features.map((feature, i) => (
                  <div key={`${feature.name}-${i}`} className="mt-[15px] flex items-center">
                    <span>{feature.name}</span>
                    <span className="ml-auto">
                      <StarRatingInput
                        value={Number(feature.rating) || 0}
                        label={feature.name}
                        onChange={(value) => setFeatures((list) => list.map((item, index) => (index === i ? { ...item, rating: value } : item)))}
                      />
                    </span>
                  </div>
                ))}
              </div>
            )}

            <div className="p-[15px] lg:w-2/3">
              <div className="mb-5">
                <label htmlFor="review-title" className={label}>
                  {t('Add title')}
                </label>
                <Input
                  id="review-title"
                  maxLength={TITLE_MAX}
                  placeholder={t('How would you summarize your review?')}
                  aria-invalid={Boolean(errors.title)}
                  className="h-auto p-3 text-sm"
                  {...register('title')}
                />
                <FieldError message={errors.title?.message && t(errors.title.message)} />
                <p className="text-right text-[#6d6e71]">
                  {TITLE_MAX - title.length} {t('characters remaining')}
                </p>
              </div>

              <label htmlFor="review-description" className={label}>
                {t('Details please! Your review helps other shoppers.')}
              </label>
              <textarea
                id="review-description"
                rows={5}
                maxLength={DESCRIPTION_MAX}
                placeholder={`${t('Did the product meet your expectations? What are your likes or dislikes')}?`}
                aria-invalid={Boolean(errors.description)}
                className={cn(controlClassName, 'h-auto p-3 text-sm')}
                {...register('description')}
              />
              <FieldError message={errors.description?.message && t(errors.description.message)} />
              <p className="mb-5 text-right text-[#6d6e71]">
                {DESCRIPTION_MAX - description.length} {t('characters remaining')}
              </p>

              <fieldset>
                <legend className={label}>{t('Would you like to sign off your User Profile name or as Anonymous')}?</legend>
                <label className="flex cursor-pointer items-center">
                  <img src={avatar} alt="" onError={() => setAvatarFailed(true)} className="size-[30px] rounded-full object-cover" />
                  <input type="radio" value={username} className="ml-1.5" {...register('username')} />
                  <span className="ml-[5px]">{titleCase(username)}</span>
                </label>
                <label className="mt-[15px] ml-9 flex w-fit cursor-pointer items-center">
                  <input type="radio" value={ANONYMOUS} {...register('username')} />
                  <span className="ml-[5px]">{t('Anonymous')}</span>
                </label>
              </fieldset>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={submit.isPending}
                  className="cursor-pointer rounded-[1.25px] bg-[linear-gradient(to_top,#dd7f32,#e28738,#e68f3f,#eb9645,#ef9e4c)] px-[15px] py-[5px] text-[15px] font-semibold text-white hover:bg-brand-orange hover:bg-none"
                >
                  {t('Submit')}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
