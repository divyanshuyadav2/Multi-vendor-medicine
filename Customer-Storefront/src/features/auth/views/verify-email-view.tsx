'use client';

import { useEffect } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter, useSearchParams } from 'next/navigation';
import { ROUTES } from '@/config/routes';
import { Button } from '@/components/ui/button';
import { FieldError } from '@/components/ui/form-field';
import { OtpInput } from '@/components/ui/otp-input';
import { isLanguage } from '@/i18n/config';
import { useI18n } from '@/i18n/i18n-provider';
import { errorMessage } from '@/lib/api/types';
import { notify } from '@/lib/notify';
import { vendorHref } from '@/features/vendor/shared/href';
import { AuthCard } from '../components/auth-card';
import { InvalidLinkCard } from '../components/invalid-link-card';
import { useResendEmailOtp, useVerifyOtp } from '../hooks';
import { OTP_LENGTH, otpSchema, type OtpValues } from '../schemas';
import { decodeVerifyEmailToken, VERIFY_EMAIL_FLOW, type VerifyEmailToken } from '../tokens';
import { usePreservedQuery } from '../use-preserved-query';

export function VerifyEmailView({ token }: { token: string }) {
  const data = decodeVerifyEmailToken(token);

  if (!data) {
    return <InvalidLinkCard retryHref={ROUTES.signUp} retryLabel="sign up again" />;
  }
  return <VerifyEmailForm data={data} />;
}

function VerifyEmailForm({ data }: { data: VerifyEmailToken }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const withQuery = usePreservedQuery();
  const { t, language, setLanguage } = useI18n();
  const verifyOtp = useVerifyOtp();
  const resendOtp = useResendEmailOtp();
  const isVendor = data.type === VERIFY_EMAIL_FLOW.vendorSignUp;

  // Vendor emails link here with ?lang=es|en.
  const langParam = searchParams.get('lang');
  useEffect(() => {
    if (isLanguage(langParam) && langParam !== language) {
      void setLanguage(langParam);
    }
  }, [langParam, language, setLanguage]);

  const { control, handleSubmit } = useForm<OtpValues>({
    resolver: zodResolver(otpSchema),
    defaultValues: { otp: '' },
  });

  const onSubmit = handleSubmit(({ otp }) =>
    verifyOtp.mutate(
      { email: data.email, otp },
      {
        onSuccess: (response) => {
          void notify.success(response.message, t('Success'));
          if (isVendor) {
            router.push(vendorHref(ROUTES.vendorCreateAccount, { email: data.email, user_id: data.user_id }));
          } else {
            router.push(withQuery(ROUTES.login));
          }
        },
        onError: (error) => void notify.error(errorMessage(error), t('Error')),
      },
    ),
  );

  const onResend = () =>
    resendOtp.mutate(data.email, {
      onSuccess: (response) => void notify.success(response.message, t('Success')),
      onError: (error) => void notify.error(errorMessage(error), t('Error')),
    });

  return (
    <AuthCard
      narrow
      lightTitle
      title={t("Verify it's you")}
      subtitle={`${t("We've sent a One Time Password (OTP) to")} ${data.email} ${t(
        'to authenticate your request. Please enter it below to complete verification.',
      )}`}
    >
      <form onSubmit={onSubmit} noValidate>
        <Controller
          control={control}
          name="otp"
          render={({ field, fieldState }) => (
            <div className="mb-6 text-center">
              <OtpInput value={field.value} onChange={field.onChange} length={OTP_LENGTH} invalid={!!fieldState.error} autoFocus />
              <FieldError message={fieldState.error && t(fieldState.error.message ?? '')} />
            </div>
          )}
        />

        <Button type="submit" fullWidth loading={verifyOtp.isPending}>
          {t('Verify OTP')}
        </Button>

        {isVendor && (
          <div className="mt-4 text-center text-[15px]">
            <button
              type="button"
              onClick={onResend}
              disabled={resendOtp.isPending}
              className="cursor-pointer font-medium text-brand-blue hover:underline disabled:opacity-60"
            >
              {t('Resend OTP')}
            </button>
            <p className="mt-3 text-neutral-600">
              {t('Having trouble with the OTP? Please contact our')} <span className="font-medium text-brand-blue">{t('Help Center')}</span>{' '}
              {t('for assistance')}
            </p>
          </div>
        )}
      </form>
    </AuthCard>
  );
}
