'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import { ROUTES } from '@/config/routes';
import { encodeVerifyEmailToken, VERIFY_EMAIL_FLOW } from '@/features/auth/tokens';
import { usePreservedQuery } from '@/features/auth/use-preserved-query';
import { useI18n } from '@/i18n/i18n-provider';
import { notify } from '@/lib/notify';
import { vendorEmailSchema, type VendorEmailValues } from '../schema';
import { VendorButton, VendorError, VendorInput } from '../shared/components/fields';
import { VendorCard } from '../shared/components/vendor-card';
import { useVerifyVendorEmail } from '../shared/hooks';
import { vendorHref } from '../shared/href';

/** A second's pause so the "OTP sent" toast is seen before leaving. */
const OTP_REDIRECT_DELAY_MS = 1000;

/** /vendor-signup: e-mail entry of the vendor registration. */
export function EmailSignupView() {
  const router = useRouter();
  const withQuery = usePreservedQuery();
  const { t, language } = useI18n();
  const verifyEmail = useVerifyVendorEmail();

  const {
    register,
    handleSubmit,
    formState: { errors, isValid },
  } = useForm<VendorEmailValues>({
    resolver: zodResolver(vendorEmailSchema),
    mode: 'onTouched',
    defaultValues: { email: '' },
  });

  const onSubmit = handleSubmit(({ email }) =>
    verifyEmail.mutate(email, {
      onSuccess: (response) => {
        // The flag may come back as "0" or 0.
        const exists = Number(response.mail_exists ?? -1);
        if (exists === 0) {
          router.push(vendorHref(ROUTES.vendorInfo, { email, lang: language }));
        } else if (exists === 1) {
          // Registered but not verified: an OTP was e-mailed; verify it on /verify-email.
          void notify.toast(response.message);
          const token = encodeVerifyEmailToken({
            user_id: response.user_id ?? null,
            email: response.email ?? email,
            type: VERIFY_EMAIL_FLOW.vendorSignUp,
          });
          window.setTimeout(() => router.push(withQuery(ROUTES.verifyEmail(token))), OTP_REDIRECT_DELAY_MS);
        } else if (exists === 2) {
          void notify.toast(response.message, 'error');
        }
      },
    }),
  );

  // Only the "required" message shows; a malformed address just keeps Next disabled.
  const emailError = errors.email?.type === 'too_small' ? errors.email.message : undefined;

  return (
    <VendorCard title={t('Please enter your email')}>
      <form onSubmit={onSubmit} noValidate>
        <div className="my-2.5">
          <VendorInput type="email" placeholder={t('Email')} aria-label={t('Email')} invalid={Boolean(errors.email)} {...register('email')} />
          <VendorError message={emailError} />
        </div>
        <VendorButton type="submit" disabled={!isValid || verifyEmail.isPending}>
          {t('Next')}
        </VendorButton>
      </form>
    </VendorCard>
  );
}
