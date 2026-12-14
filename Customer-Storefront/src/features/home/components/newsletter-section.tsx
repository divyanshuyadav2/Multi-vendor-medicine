'use client';

import { useState, type FormEvent } from 'react';
import Image from 'next/image';
import { useT } from '@/i18n/i18n-provider';
import { notify } from '@/lib/notify';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Newsletter band. The API has no subscribe endpoint (the Angular form did
 * nothing), so this validates the address and tells the visitor it isn't
 * available yet. Wire `onSubmit` to the endpoint once the backend adds one.
 */
export function NewsletterSection() {
  const t = useT();
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!EMAIL_REGEX.test(email.trim())) {
      setError(t('Please enter a valid email address'));
      return;
    }
    setError(null);
    void notify.toast(t('Newsletter sign-up is coming soon. Thanks for your interest!'), 'info');
  };

  return (
    <section aria-labelledby="newsletter-title" className="mt-[30px] bg-[#19232f] py-[25px]">
      <div className="grid bs-container items-center gap-4 lg:grid-cols-[7fr_5fr]">
        <div className="flex items-center gap-4">
          <Image src="/images/msg-icon.png" alt="" width={67} height={51} className="w-[60px] sm:w-[67px]" />
          <div>
            <h2 id="newsletter-title" className="text-2xl leading-7 font-semibold tracking-[0.5px] text-white uppercase">
              {t('NEWSLETTER')}
            </h2>
            <p className="text-[15px] font-semibold tracking-[0.5px] text-[#a6a6a6]">
              {t('Join our CureMedz Community! Be connected and get periodic updates')}.
            </p>
          </div>
        </div>

        <form onSubmit={onSubmit} noValidate>
          <div className="flex">
            <label htmlFor="newsletter-email" className="sr-only">
              {t('Enter Your Email Address')}
            </label>
            <input
              id="newsletter-email"
              type="email"
              autoComplete="email"
              placeholder={t('Enter Your Email Address')}
              value={email}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? 'newsletter-error' : undefined}
              onChange={(event) => {
                setEmail(event.target.value);
                setError(null);
              }}
              className="h-[50px] min-w-0 flex-1 rounded-l-sm bg-white px-4 text-sm font-medium tracking-[0.5px] text-ink focus:outline-2 focus:outline-brand-orange"
            />
            <button
              type="submit"
              className="h-[50px] shrink-0 cursor-pointer rounded-r-sm bg-linear-to-b from-[#fc9734] via-[#f6881d] to-[#f07905] px-4 text-base font-semibold tracking-[0.5px] text-white"
            >
              {t('Subscribe Now')}
            </button>
          </div>
          {error && (
            <p id="newsletter-error" role="alert" className="mt-1.5 text-sm text-[#ff8a8a]">
              {error}
            </p>
          )}
        </form>
      </div>
    </section>
  );
}
