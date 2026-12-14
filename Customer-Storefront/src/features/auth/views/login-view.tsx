'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ROUTES, safeReturnUrl } from '@/config/routes';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { FormField } from '@/components/ui/form-field';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/password-input';
import { errorMessage } from '@/lib/api/types';
import { useT } from '@/i18n/i18n-provider';
import { notify } from '@/lib/notify';
import { AuthCard, AuthLink } from '../components/auth-card';
import { useLogin } from '../hooks';
import { loginSchema, type LoginValues } from '../schemas';
import { usePreservedQuery } from '../use-preserved-query';

export function LoginView() {
  const t = useT();
  const router = useRouter();
  const searchParams = useSearchParams();
  const withQuery = usePreservedQuery();
  const returnUrl = safeReturnUrl(searchParams.get('returnUrl'));
  const login = useLogin();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    mode: 'onTouched',
    defaultValues: { email: '', password: '', remember: false },
  });

  const onSubmit = handleSubmit((values) =>
    login.mutate(values, {
      onSuccess: () => {
        router.replace(returnUrl);
        router.refresh();
      },
      onError: (error) => void notify.error(errorMessage(error)),
    }),
  );

  return (
    <AuthCard
      title={t('User Sign in')}
      subtitle={t('Get access to your Orders, Shopping Lists, Recommendations and more.')}
      footer={
        <>
          {t("Don't have an account?")} <AuthLink href={withQuery(ROUTES.signUp)}>{t('Sign up to become a CureMedz!')}</AuthLink>
        </>
      }
    >
      {login.isSuccess && <Alert tone="success">{t('You have successfully logged in. Please wait while we redirect you…')}</Alert>}

      <form onSubmit={onSubmit} noValidate>
        {/* Angular accepted an email or a phone number here, and only checked it wasn't empty. */}
        <FormField label={t('Email or phone number')} error={errors.email?.message}>
          <Input type="text" autoComplete="username" placeholder={t('Email')} {...register('email')} />
        </FormField>

        <FormField label={t('Enter your password')} error={errors.password?.message} className="mb-2">
          <PasswordInput autoComplete="current-password" placeholder={t('Password')} {...register('password')} />
        </FormField>

        <div className="mb-4 flex justify-end">
          <Link href={ROUTES.forgotPassword} className="text-[15px] text-link hover:underline">
            {t('Forgot Password?')}
          </Link>
        </div>

        <Checkbox
          className="mb-2.5"
          label={t('Keep me signed in')}
          description={t('To protect your account, uncheck this option if using a public or shared device.')}
          {...register('remember')}
        />

        <Button type="submit" fullWidth loading={login.isPending} disabled={login.isSuccess}>
          {t('Sign In')}
        </Button>
      </form>
    </AuthCard>
  );
}
