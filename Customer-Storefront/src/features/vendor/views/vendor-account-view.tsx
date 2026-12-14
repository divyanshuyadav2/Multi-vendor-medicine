'use client';

import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import { ROUTES } from '@/config/routes';
import { Spinner } from '@/components/ui/spinner';
import { useT } from '@/i18n/i18n-provider';
import { PASSWORD_MISMATCH_MESSAGE, vendorAccountSchema, type VendorAccountValues } from '../schema';
import { VendorButton, VendorError, VendorField, VendorInput, VendorRow, VendorSelect } from '../shared/components/fields';
import { VendorCard } from '../shared/components/vendor-card';
import { useSaveVendorStep, useVendorDetails, useVendorQuery } from '../shared/hooks';
import { vendorHref } from '../shared/href';
import { MARKETPLACE, type Marketplace, type VendorDetails } from '../shared/types';

/** New accounts validate the password pair; a saved account has none. */
const NEW_ACCOUNT_RESOLVER = zodResolver(vendorAccountSchema(true));
const SAVED_ACCOUNT_RESOLVER = zodResolver(vendorAccountSchema(false));

function isMarketplace(value: string): value is Marketplace {
  return value === MARKETPLACE.india || value === MARKETPLACE.panama;
}

/** The registration form of each marketplace. */
function marketplaceHref(marketplace: Marketplace, email: string, userId: string | number | null | undefined) {
  const path = marketplace === MARKETPLACE.india ? ROUTES.vendorIndia : ROUTES.vendorCreateAccount;
  return vendorHref(path, { email, user_id: userId });
}

/**
 * /vendor-signup/info?email=&user_id=. A saved account (vendor-signup-details
 * answers) has no password fields, and Next just opens the chosen marketplace's form.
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
    marketplace: user?.country_id ? String(user.country_id) : '',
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
  const [marketplace, password, confirmation] = useWatch({ control, name: ['marketplace', 'password', 'password_confirmation'] });
  const save = useSaveVendorStep(isMarketplace(marketplace) ? marketplace : MARKETPLACE.panama, email);

  const onSubmit = handleSubmit((values) => {
    if (!isMarketplace(values.marketplace)) {
      window.alert(t('Please select marketplace'));
      return;
    }
    const target = values.marketplace;
    save.submit(
      {
        BasicDetail: {
          email: values.email,
          marketplace: values.marketplace,
          device_type: user?.device_type ?? 'website',
          user_type: 'supplier',
          first_name: values.first_name,
          last_name: values.last_name,
          password_confirmation: values.password_confirmation,
          password: values.password,
        },
        user_id: userId || null,
      },
      { onSaved: (response) => router.push(marketplaceHref(target, email, response.user_id)) },
    );
  });

  /** A saved account skips validation and saving. */
  const openSavedForm = () => {
    if (!email) {
      window.alert(t('Email not found'));
      return;
    }
    if (!isMarketplace(marketplace)) {
      window.alert(t('Please select marketplace'));
      return;
    }
    router.push(marketplaceHref(marketplace, email, userId));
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
        <VendorField spacing="both" label={t('Marketplace')} htmlFor="vendor-marketplace">
          <VendorSelect id="vendor-marketplace" className="bg-linear-to-b from-[#f7f8fa] to-[#e7e9ec] text-ink" {...register('marketplace')}>
            <option value="">{t('Select marketplace')}</option>
            <option value={MARKETPLACE.panama}>{t('Panama')}</option>
            <option value={MARKETPLACE.india}>{t('India')}</option>
          </VendorSelect>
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
