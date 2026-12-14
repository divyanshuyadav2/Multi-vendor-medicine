'use client';

import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import { ROUTES } from '@/config/routes';
import { Button } from '@/components/ui/button';
import { FieldError, FormField } from '@/components/ui/form-field';
import { Input } from '@/components/ui/input';
import { OtpInput } from '@/components/ui/otp-input';
import { errorMessage } from '@/lib/api/types';
import { useT } from '@/i18n/i18n-provider';
import { notify } from '@/lib/notify';
import { AuthCard } from '../components/auth-card';
import { useForgotPassword, useVerifyOtp } from '../hooks';
import { forgotPasswordEmailSchema, OTP_LENGTH, otpSchema, type ForgotPasswordEmailValues, type OtpValues } from '../schemas';
import { encodeResetPasswordToken } from '../tokens';

/**
 * Step 1: email -> OTP is sent. Step 2: OTP -> /reset-password/:token.
 */
export function ForgotPasswordView() {
  const t = useT();
  const [email, setEmail] = useState<string | null>(null);
  const sendOtp = useForgotPassword();

  const requestOtp = (address: string, onSent?: () => void) =>
    sendOtp.mutate(address, {
      onSuccess: (response) => {
        void notify.success(response.message);
        setEmail(address);
        onSent?.();
      },
      onError: (error) => void notify.error(errorMessage(error)),
    });

  return (
    <AuthCard
      narrow
      lightTitle={Boolean(email)}
      title={email ? t("Verify it's you") : t('Forgot your password ?')}
      subtitle={
        email
          ? `${t("We've sent a One Time Password (OTP) to")} ${email} ${t('to authenticate your request. Please enter it below to complete verification.')}`
          : t('We can gladly assist you.')
      }
    >
      {email ? (
        <OtpStep email={email} resending={sendOtp.isPending} onResend={() => requestOtp(email)} onChangeEmail={() => setEmail(null)} />
      ) : (
        <EmailStep pending={sendOtp.isPending} onSubmit={(values) => requestOtp(values.email)} />
      )}
    </AuthCard>
  );
}

function EmailStep({ pending, onSubmit }: { pending: boolean; onSubmit: (values: ForgotPasswordEmailValues) => void }) {
  const t = useT();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotPasswordEmailValues>({
    resolver: zodResolver(forgotPasswordEmailSchema),
    mode: 'onTouched',
    defaultValues: { email: '' },
  });

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      {/* Angular accepted an email or a phone number here. */}
      <FormField label={t('Email or phone number')} error={errors.email?.message}>
        <Input type="text" autoComplete="username" placeholder={t('Email')} {...register('email')} />
      </FormField>
      <Button type="submit" fullWidth loading={pending}>
        {t('Continue')}
      </Button>
    </form>
  );
}

function OtpStep({ email, resending, onResend, onChangeEmail }: { email: string; resending: boolean; onResend: () => void; onChangeEmail: () => void }) {
  const t = useT();
  const router = useRouter();
  const verifyOtp = useVerifyOtp();
  const { control, handleSubmit } = useForm<OtpValues>({
    resolver: zodResolver(otpSchema),
    defaultValues: { otp: '' },
  });

  const onSubmit = handleSubmit(({ otp }) =>
    verifyOtp.mutate(
      { email, otp },
      {
        onSuccess: (response) => {
          void notify.success(response.message);
          router.push(ROUTES.resetPassword(encodeResetPasswordToken(response.user_id)));
        },
        onError: (error) => void notify.error(errorMessage(error)),
      },
    ),
  );

  return (
    <form onSubmit={onSubmit} noValidate>
      <Controller
        control={control}
        name="otp"
        render={({ field, fieldState }) => (
          <div className="mb-6 text-center">
            <OtpInput value={field.value} onChange={field.onChange} length={OTP_LENGTH} invalid={!!fieldState.error} autoFocus />
            <FieldError message={fieldState.error?.message} />
          </div>
        )}
      />

      <Button type="submit" fullWidth loading={verifyOtp.isPending}>
        {t('Verify OTP')}
      </Button>

      <div className="mt-4 flex justify-between text-[15px]">
        <button type="button" onClick={onChangeEmail} className="cursor-pointer text-brand-blue hover:underline">
          {t('Use a different email')}
        </button>
        <button type="button" onClick={onResend} disabled={resending} className="cursor-pointer text-brand-blue hover:underline disabled:opacity-60">
          {resending ? t('Sending…') : t('Resend OTP')}
        </button>
      </div>
    </form>
  );
}
