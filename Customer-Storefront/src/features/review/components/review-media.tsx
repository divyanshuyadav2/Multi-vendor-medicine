'use client';

/* eslint-disable @next/next/no-img-element -- uploaded media lives on the API bucket */
import { useRef, type ChangeEvent } from 'react';
import { Plus, X } from 'lucide-react';
import { Spinner } from '@/components/ui/spinner';
import { useT } from '@/i18n/i18n-provider';
import { errorMessage } from '@/lib/api/types';
import { notify } from '@/lib/notify';
import { useUploadReviewMedia } from '../hooks';

export const MAX_REVIEW_MEDIA = 5;
const MAX_FILE_MB = 5;
const isVideo = (url: string) => /\.(mp4|webm|ogg|mov|m4v)(\?|#|$)/i.test(url);

/** "Add Photo or Video": up to 5 files of at most 5MB, each uploaded straight away. */
export function ReviewMedia({ urls, onChange }: { urls: string[]; onChange: (urls: string[]) => void }) {
  const t = useT();
  const input = useRef<HTMLInputElement>(null);
  const upload = useUploadReviewMedia();

  const onFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = ''; // so the same file can be picked again
    if (!file) return;
    if (file.size / 1024 / 1024 > MAX_FILE_MB) return void notify.toast(t('Please Upload file less than 5mb'), 'error');
    if (urls.length >= MAX_REVIEW_MEDIA) return void notify.toast(t('Only 5 images are allowed per review'), 'error');
    upload.mutate(file, {
      onSuccess: (url) => onChange([...urls, url]),
      onError: (error) => void notify.toast(errorMessage(error), 'error'),
    });
  };

  return (
    <div className="flex flex-wrap gap-5">
      <button
        type="button"
        onClick={() => input.current?.click()}
        disabled={upload.isPending}
        aria-label={t('Add Photo or Video')}
        className="relative grid size-[90px] shrink-0 cursor-pointer place-items-center border-2 border-dashed border-[#aab7b8] bg-[#fafafa] text-[#aab7b8] disabled:cursor-wait"
      >
        <Plus className="size-[26px]" strokeWidth={2.5} aria-hidden />
        {upload.isPending && (
          <span className="absolute inset-0 grid place-items-center bg-white/75">
            <Spinner className="size-8 text-brand-navy" />
          </span>
        )}
      </button>
      <input ref={input} type="file" accept="image/*,video/*" onChange={onFile} className="hidden" />
      {urls.map((url, i) => (
        <div key={`${url}-${i}`} className="relative">
          {isVideo(url) ? <video src={url} controls className="h-[90px]" /> : <img src={url} alt="" className="size-[90px] object-cover" />}
          <button
            type="button"
            onClick={() => onChange(urls.filter((_, index) => index !== i))}
            aria-label={t('Remove')}
            className="absolute top-[5px] right-[5px] z-[3] grid size-[22px] cursor-pointer place-items-center rounded-full bg-white shadow-[0_1px_2px_0_rgb(88_88_88/75%)]"
          >
            <X className="size-3" strokeWidth={3} aria-hidden />
          </button>
        </div>
      ))}
    </div>
  );
}
