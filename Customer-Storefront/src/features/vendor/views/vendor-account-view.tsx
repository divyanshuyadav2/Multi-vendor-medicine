'use client';

import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import { ROUTES } from '@/config/routes';
import { Spinner } from '@/components/ui/spinner';
import { useT } from '@/i18n/i18n-provider';
import { PASSWORD_MISMATCH_MESSAGE, vendorAccountSchema, type VendorAccountValues } from '../schema';
import { VendorButton, VendorError, VendorField, VendorInput, VendorRow } from '../shared/components/fields';
import { VendorCard } from '../shared/components/vendor-card';
import { useSaveVendorStep, useVendorDetails, useVendorQuery } from '../shared/hooks';
import { vendorHref } from '../shared/href';
import { MARKETPLACE, type VendorDetails } from '../shared/types';

/** New accounts validate the password pair; a saved account has none. */
const NEW_ACCOUNT_RESOLVER = zodResolver(vendorAccountSchema(true));
const SAVED_ACCOUNT_RESOLVER = zodResolver(vendorAccountSchema(false));

/** The registration form (CureMedz is India only). */
function registrationHref(email: string, userId: string | number | null | undefined) {
  return vendorHref(ROUTES.vendorIndia, { email, user_id: userId });
}

/**
 * /vendor-signup/info?email=&user_id=. A saved account (vendor-signup-details
 * answers) has no password fields, and Next just opens the registration form.
 */
export function VendorAccountView() {
  const t = useT();
  const { email, userId } = useVendorQuery();
  const details = useVendorDetails(email);

  if (details.isPending) {
    return (
      <VendorCard title={t('Tell us about yourself')}>
        <Spinner className="mx-auto my-10 block size-8 text-brand-orange" />
      </VendorCard>
    );
  }
  return <VendorAccountForm saved={details.data ?? null} email={email} userId={userId} />;
}

interface VendorAccountFormProps {
  saved: VendorDetails | null;
  email: string;
  userId: string | null;
}

function VendorAccountForm({ saved, email, userId }: VendorAccountFormProps) {
  const router = useRouter();
  const t = useT();
  const isEdit = Boolean(saved);
  const user = saved?.user;
  const [defaultValues] = useState(() => ({
    first_name: user?.first_name ?? '',
    last_name: user?.last_name ?? '',
    email: user?.email ?? email,
    password: '',
    password_confirmation: '',
  }));

  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isValid },
  } = useForm<VendorAccountValues>({
    resolver: isEdit ? SAVED_ACCOUNT_RESOLVER : NEW_ACCOUNT_RESOLVER,
    mode: 'onTouched',
    defaultValues,
  });
  const [password, confirmation] = useWatch({ control, name: ['password', 'password_confirmation'] });
  const save = useSaveVendorStep(email);

  const onSubmit = handleSubmit((values) => {
    save.submit(
      {
        BasicDetail: {
          email: values.email,
          marketplace: MARKETPLACE.india,
          device_type: user?.device_type ?? 'website',
          user_type: 'supplier',
          first_name: values.first_name,
          last_name: values.last_name,
          password_confirmation: values.password_confirmation,
          password: values.password,
        },
        user_id: userId || null,
      },
      { onSaved: (response) => router.push(registrationHref(email, response.user_id)) },
    );
  });

  /** A saved account skips validation and saving. */
  const openSavedForm = () => {
    if (!email) {
      window.alert(t('Email not found'));
      return;
    }
    router.push(registrationHref(email, userId));
  };

  const mismatch = Boolean(confirmation) && password !== confirmation;

  return (
    <VendorCard title={t('Tell us about yourself')}>
      <form onSubmit={onSubmit} noValidate className="flex flex-col">
        <VendorRow>
          <VendorField spacing="both" label={t('First name')} htmlFor="vendor-first-name" error={errors.first_name?.message}>
            <VendorInput id="vendor-first-name" placeholder={t('First name')} invalid={Boolean(errors.first_name)} {...register('first_name')} />
          </VendorField>
          <VendorField spacing="both" label={t('Last name')} htmlFor="vendor-last-name" error={errors.last_name?.message}>
            <VendorInput id="vendor-last-name" placeholder={t('Last name')} invalid={Boolean(errors.last_name)} {...register('last_name')} />
          </VendorField>
        </VendorRow>
        <VendorField spacing="both" error={errors.email?.message}>
          <VendorInput type="email" readOnly placeholder={t('Email')} aria-label={t('Email')} invalid={Boolean(errors.email)} {...register('email')} />
        </VendorField>
        {!isEdit && (
          <>
            <VendorField spacing="both" label={t('Password')} htmlFor="vendor-password" error={errors.password?.message}>
              <VendorInput
                id="vendor-password"
                type="password"
                autoComplete="new-password"
                placeholder={t('Password')}
                invalid={Boolean(errors.password)}
                {...register('password')}
              />
            </VendorField>
            <VendorField spacing="both" label={t('Confirm password')} htmlFor="vendor-password-confirmation">
              <VendorInput
                id="vendor-password-confirmation"
                type="password"
                autoComplete="new-password"
                placeholder={t('Confirm password')}
                invalid={errors.password_confirmation?.type === 'too_small'}
                {...register('password_confirmation')}
              />
              {/* Required only after a touch; a mismatch shows straight away, as a form-level error. */}
              <VendorError message={errors.password_confirmation?.type === 'too_small' ? errors.password_confirmation.message : undefined} />
              <VendorError message={mismatch ? PASSWORD_MISMATCH_MESSAGE : undefined} />
            </VendorField>
          </>
        )}
        {isEdit ? (
          <VendorButton onClick={openSavedForm}>{t('Next-Business Registration')}</VendorButton>
        ) : (
          <VendorButton type="submit" disabled={!isValid || save.isPending}>
            {t('Next-Business Registration')}
          </VendorButton>
        )}
      </form>
    </VendorCard>
  );
}
