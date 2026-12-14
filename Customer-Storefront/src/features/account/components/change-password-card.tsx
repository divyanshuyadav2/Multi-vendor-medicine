'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { FieldError } from '@/components/ui/form-field';
import { changePasswordSchema, type ChangePasswordValues } from '@/features/auth/schemas';
import { useT } from '@/i18n/i18n-provider';
import { errorMessage } from '@/lib/api/types';
import { cn } from '@/lib/cn';
import { notify } from '@/lib/notify';
import { useChangePassword } from '../hooks';
import { AccountCard, CardHead, InfoRow, PencilLink } from './profile-parts';

const EMPTY: ChangePasswordValues = { current_password: '', password: '', password_confirmation: '' };
export const accountInputClassName =
  'block w-full rounded-[3px] border border-[#ced4da] bg-white px-3 py-[9px] text-[15px] text-[#495057] focus:border-[#80bdff] focus:outline-none aria-invalid:border-danger disabled:cursor-not-allowed disabled:bg-[#fafafa]';
export const smallButtonClassName =
  'cursor-pointer rounded-[3px] bg-[#007bff] px-3 py-1.5 text-[13px] text-white hover:bg-[#0069d9] disabled:cursor-not-allowed disabled:opacity-60';

/** "Password" card under the profile (Angular: app-change-password). */
export function ChangePasswordCard() {
  const t = useT();
  const [editing, setEditing] = useState(false);
  const changePassword = useChangePassword();
  const { register, handleSubmit, reset, formState } = useForm<ChangePasswordValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: EMPTY,
  });
  const { errors } = formState;
  const close = () => {
    reset(EMPTY);
    setEditing(false);
  };
  const onSubmit = handleSubmit((values) =>
    changePassword.mutate(values, {
      onSuccess: (response) => {
        close();
        void notify.toast(response.message || t('Password changed successfully'), 'success');
      },
      onError: (error) => void notify.error(errorMessage(error) || t('Something went wrong')),
    }),
  );

  const field = (name: keyof ChangePasswordValues, label: string, autoComplete: string) => (
    <div className="mb-4 lg:w-1/2 lg:pr-[15px]">
      <label htmlFor={`cp-${name}`} className="mb-1 block text-[13px] font-medium tracking-[0.5px]">
        {t(label)}
      </label>
      <input
        id={`cp-${name}`}
        type="password"
        autoComplete={autoComplete}
        placeholder={t(label)}
        aria-invalid={errors[name] ? true : undefined}
        className={accountInputClassName}
        {...register(name)}
      />
      <FieldError message={errors[name]?.message && t(errors[name].message)} />
    </div>
  );

  return (
    <AccountCard className="mt-[15px]">
      <CardHead title={t('Password')} action={<PencilLink onClick={() => setEditing(true)}>{t('Change Password')}</PencilLink>} />
      {editing ? (
        <form onSubmit={onSubmit} noValidate className="mt-[15px]">
          {field('current_password', 'Current Password', 'current-password')}
          {field('password', 'New Password', 'new-password')}
          {field('password_confirmation', 'Confirm Password', 'new-password')}
          <div className="flex gap-6">
            <button type="submit" disabled={changePassword.isPending} className={smallButtonClassName}>
              {changePassword.isPending ? t('Saving...') : t('Save Changes')}
            </button>
            <button type="button" onClick={close} className={cn(smallButtonClassName)}>
              {t('Cancel')}
            </button>
          </div>
        </form>
      ) : (
        <InfoRow label={t('Current Password')} large className="mt-[15px] mb-4">
          **********
        </InfoRow>
      )}
    </AccountCard>
  );
}
