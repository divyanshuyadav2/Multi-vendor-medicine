'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import { ROUTES } from '@/config/routes';
import { Button } from '@/components/ui/button';
import { FormField } from '@/components/ui/form-field';
import { Input } from '@/components/ui/input';
import { errorMessage } from '@/lib/api/types';
import { useT } from '@/i18n/i18n-provider';
import { notify } from '@/lib/notify';
import { AuthCard } from '../components/auth-card';
import { InvalidLinkCard } from '../components/invalid-link-card';
import { useResetPassword } from '../hooks';
import { resetPasswordSchema, type ResetPasswordValues } from '../schemas';
import { decodeResetPasswordToken } from '../tokens';

export function ResetPasswordView({ token }: { token: string }) {
  const userId = decodeResetPasswordToken(token);

  if (userId === null) {
    return <InvalidLinkCard retryHref={ROUTES.forgotPassword} retryLabel="request a new password reset" />;
  }
  return <ResetPasswordForm userId={userId} />;
}

function ResetPasswordForm({ userId }: { userId: number | string }) {
  const t = useT();
  const router = useRouter();
  const resetPassword = useResetPassword();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ResetPasswordValues>({
    resolver: zodResolver(resetPasswordSchema),
    mode: 'onTouched',
    defaultValues: { password: '', confirm_password: '' },
  });

  const onSubmit = handleSubmit((values) =>
    resetPassword.mutate(
      { user_id: userId, ...values },
      {
        onSuccess: (response) => {
          void notify.success(response.message);
          router.replace(ROUTES.login);
        },
        onError: (error) => void notify.error(errorMessage(error)),
      },
    ),
  );

  return (
    <AuthCard narrow title={t('Create new password')} subtitle={t("We'll ask for this password whenever you sign in.")}>
      <form onSubmit={onSubmit} noValidate>
        <FormField label={t('New Password')} error={errors.password?.message}>
          <Input type="password" autoComplete="new-password" placeholder={t('Password')} {...register('password')} />
        </FormField>
        <FormField label={t('Confirm Password')} error={errors.confirm_password?.message}>
          <Input type="password" autoComplete="new-password" placeholder={t('Confirm password')} {...register('confirm_password')} />
        </FormField>
        <Button type="submit" fullWidth loading={resetPassword.isPending}>
          {t('Reset Password')}
        </Button>
      </form>
    </AuthCard>
  );
}
