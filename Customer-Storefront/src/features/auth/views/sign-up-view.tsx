'use client';

import { Controller, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import { ROUTES } from '@/config/routes';
import { PhoneInput } from '@/components/form/phone-input';
import { phoneRule } from '@/lib/phone-rules';
import { Button } from '@/components/ui/button';
import { FormField } from '@/components/ui/form-field';
import { Input, Select } from '@/components/ui/input';
import { errorMessage } from '@/lib/api/types';
import { useT } from '@/i18n/i18n-provider';
import { notify } from '@/lib/notify';
import { AuthCard, AuthLink } from '../components/auth-card';
import { useSignUp } from '../hooks';
import { GENDER_OPTIONS, SIGN_UP_DEFAULTS, signUpSchema, type SignUpValues } from '../schemas';
import { encodeVerifyEmailToken, VERIFY_EMAIL_FLOW } from '../tokens';
import { usePreservedQuery } from '../use-preserved-query';

export function SignUpView() {
  const t = useT();
  const router = useRouter();
  const withQuery = usePreservedQuery();
  const signUp = useSignUp();

  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<SignUpValues>({
    resolver: zodResolver(signUpSchema),
    mode: 'onTouched',
    defaultValues: SIGN_UP_DEFAULTS,
  });
  const callingCode = useWatch({ control, name: 'calling_code' });

  const onSubmit = handleSubmit((values) =>
    signUp.mutate(values, {
      onSuccess: () => {
        void notify.success(t('Registered successfully, please check your email for the verification code.'));
        const token = encodeVerifyEmailToken({
          user_id: null,
          email: values.email,
          type: VERIFY_EMAIL_FLOW.customerSignUp,
        });
        router.push(withQuery(ROUTES.verifyEmail(token)));
      },
      onError: (error) => void notify.error(errorMessage(error)),
    }),
  );

  return (
    <AuthCard
      title={t('User Sign up')}
      subtitle={t('Create your new account with CureMedz!')}
      footer={
        <>
          {t('Already have an account?')} <AuthLink href={withQuery(ROUTES.login)}>{t('Sign in')}</AuthLink>
        </>
      }
    >
      <form onSubmit={onSubmit} noValidate>
        <div className="grid gap-x-4 lg:grid-cols-2">
          <FormField label={t('First Name')} required error={errors.first_name?.message}>
            <Input autoComplete="given-name" placeholder={t('First Name')} {...register('first_name')} />
          </FormField>
          <FormField label={t('Last Name')} required error={errors.last_name?.message}>
            <Input autoComplete="family-name" placeholder={t('Last Name')} {...register('last_name')} />
          </FormField>
        </div>

        <FormField label={t('Gender')} error={errors.gender?.message}>
          <Select {...register('gender')}>
            <option value="">{t('Select Gender')}</option>
            {GENDER_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {t(option.label)}
              </option>
            ))}
          </Select>
        </FormField>

        <FormField label={t('Date of Birth')} required error={errors.dob?.message}>
          <Input type="date" autoComplete="bday" {...register('dob')} />
        </FormField>

        <FormField label={t('Email address')} required error={errors.email?.message}>
          <Input type="email" autoComplete="email" placeholder={t('Email')} {...register('email')} />
        </FormField>

        <Controller
          control={control}
          name="mobile"
          render={({ field, fieldState }) => (
            <FormField label={t('Phone Number')} required error={fieldState.error?.message}>
              <PhoneInput
                name={field.name}
                ref={field.ref}
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                dialCode={callingCode}
                onDialCodeChange={(code) => {
                  setValue('calling_code', code);
                  // A shorter country cuts the extra digits; recheck once the user has been in the field.
                  setValue('mobile', field.value.slice(0, phoneRule(code).max), { shouldValidate: fieldState.isTouched });
                }}
                maxLength={phoneRule(callingCode).max}
                placeholder={t('Phone Number')}
              />
            </FormField>
          )}
        />

        <div className="grid gap-x-4 lg:grid-cols-2">
          {/* Plain fields, no asterisk or show/hide, as in Angular (still required). */}
          <FormField label={t('Password')} error={errors.password?.message}>
            <Input type="password" autoComplete="new-password" placeholder={t('Password')} {...register('password')} />
          </FormField>
          <FormField label={t('Confirm Password')} error={errors.password_confirmation?.message}>
            <Input type="password" autoComplete="new-password" placeholder={t('Confirm Password')} {...register('password_confirmation')} />
          </FormField>
        </div>

        <p className="mb-[13px] text-base leading-5 tracking-[0.5px] text-ink">
          {t('By clicking Sign Up, you acknowledge you have read and agreed to our Terms of Use and Privacy Policy.')}
        </p>

        <Button type="submit" fullWidth loading={signUp.isPending}>
          {t('Sign Up')}
        </Button>
      </form>
    </AuthCard>
  );
}
