'use client';

import { useRef, useState, type ChangeEvent, type FormEvent, type ReactNode } from 'react';
import { PhoneInput } from '@/components/form/phone-input';
import { FieldError } from '@/components/ui/form-field';
import { Spinner } from '@/components/ui/spinner';
import { DEFAULT_DIAL_CODE } from '@/data/calling-codes';
import { phoneRule } from '@/features/address/utils';
import { GENDER_OPTIONS } from '@/features/auth/schemas';
import { useT } from '@/i18n/i18n-provider';
import { errorMessage } from '@/lib/api/types';
import { cn } from '@/lib/cn';
import { notify } from '@/lib/notify';
import { useHydrated } from '@/lib/use-hydrated';
import { MAX_PROFILE_IMAGE_BYTES, profileImageUrl, profileInitial, type Profile } from '../api';
import { accountInputClassName, ChangePasswordCard } from '../components/change-password-card';
import { OtpDialog } from '../components/otp-dialog';
import { AccountCard, ProfileAvatar } from '../components/profile-parts';
import { useProfile, useProfileActions } from '../hooks';
import { AccountSkeleton } from './user-profile-view';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const inputClassName = cn(accountInputClassName, 'p-3 text-base');
const labelClassName = 'my-[2.5px] flex text-[15px] leading-5 font-medium tracking-[0.5px]';
const saveButtonClassName =
  'mt-[25px] h-12 w-[130px] cursor-pointer rounded-[3px] border border-[#e0e0e0] bg-brand-orange text-base font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60';

/** "Edit" / "Cancel" toggle (Angular: .edit__button). */
function EditToggle({ editing, onToggle, className }: { editing: boolean; onToggle: () => void; className?: string }) {
  const t = useT();
  return (
    <button type="button" onClick={onToggle} className={cn('cursor-pointer text-sm font-medium text-[#2874f0] hover:underline', className)}>
      {editing ? t('Cancel') : t('Edit')}
    </button>
  );
}

function Field({ label, htmlFor, error, children, action }: { label: string; htmlFor: string; error?: string; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-4">
      <div className={labelClassName}>
        <label htmlFor={htmlFor}>{label}</label>
        {action && <span className="ml-auto">{action}</span>}
      </div>
      {children}
      <FieldError message={error} />
    </div>
  );
}

/** Name, gender and photo (saved together). */
function PersonalInfoForm({ profile }: { profile: Profile }) {
  const t = useT();
  const { saveInfo, uploadImage } = useProfileActions();
  const fileRef = useRef<HTMLInputElement>(null);
  const [editing, setEditing] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const initial = { first_name: profile.first_name ?? '', last_name: profile.last_name ?? '', gender: profile.gender ?? '' };
  const [values, setValues] = useState(initial);
  const [image, setImage] = useState(profileImageUrl(profile));
  const [preview, setPreview] = useState<string | null>(null);
  const [imageFailed, setImageFailed] = useState(false);

  const errors = submitted
    ? {
        first_name: values.first_name.trim() ? undefined : t('Please enter First Name'),
        last_name: values.last_name.trim() ? undefined : t('Please enter Last Name'),
        gender: values.gender ? undefined : t('Please select Gender'),
      }
    : {};

  const cancel = () => {
    setValues(initial);
    setImage(profileImageUrl(profile));
    setPreview(null);
    setSubmitted(false);
    setEditing(false);
  };

  const onFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (file.size > MAX_PROFILE_IMAGE_BYTES) return void notify.toast(t('Please Upload file less than 5mb'), 'warning');
    const local = URL.createObjectURL(file);
    setPreview(local);
    setImageFailed(false);
    uploadImage.mutate(
      { file, userId: profile.id },
      {
        onSuccess: (url) => setImage(url),
        onError: (error) => void notify.toast(errorMessage(error) || t('Image upload failed'), 'error'),
        onSettled: () => {
          URL.revokeObjectURL(local);
          setPreview(null);
        },
      },
    );
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    setSubmitted(true);
    if (uploadImage.isPending) return void notify.toast(t('Please wait, image is uploading'), 'info');
    if (!values.first_name.trim() || !values.last_name.trim() || !values.gender) return;
    saveInfo.mutate(
      { ...values, profile_image: image },
      {
        onSuccess: (response) => {
          setEditing(false);
          setSubmitted(false);
          void notify.toast(response.message || t('Profile updated successfully'), 'success');
        },
        onError: (error) => void notify.error(errorMessage(error)),
      },
    );
  };

  const shown = preview ?? (imageFailed ? null : image);
  return (
    <>
      <div className="flex items-center border-b border-[#e2e2e2] pb-[5px]">
        <h2 className="mr-4 text-base leading-5 font-medium">{t('Personal Information')}</h2>
        <EditToggle editing={editing} onToggle={editing ? cancel : () => setEditing(true)} />
      </div>
      <form onSubmit={onSubmit} noValidate className="pb-[30px]">
        <div className="mt-[15px] mb-4">
          <p className={labelClassName}>{t('Profile Picture')}</p>
          <button
            type="button"
            disabled={!editing || uploadImage.isPending}
            onClick={() => fileRef.current?.click()}
            aria-label={t('Change profile picture')}
            className={cn('relative block rounded-full', editing ? 'cursor-pointer' : 'cursor-default')}
          >
            <ProfileAvatar image={shown} initial={profileInitial(profile)} size={90} onError={() => setImageFailed(true)} />
            {uploadImage.isPending && (
              <span className="absolute inset-0 grid place-items-center rounded-full bg-white/60">
                <Spinner className="size-6" />
              </span>
            )}
          </button>
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={onFile} />
        </div>
        <div className="grid gap-x-[30px] lg:grid-cols-2">
          <Field label={t('First Name')} htmlFor="ep-first" error={errors.first_name}>
            <input
              id="ep-first"
              value={values.first_name}
              disabled={!editing}
              placeholder={t('First Name')}
              aria-invalid={errors.first_name ? true : undefined}
              onChange={(event) => setValues({ ...values, first_name: event.target.value })}
              className={inputClassName}
            />
          </Field>
          <Field label={t('Last Name')} htmlFor="ep-last" error={errors.last_name}>
            <input
              id="ep-last"
              value={values.last_name}
              disabled={!editing}
              placeholder={t('Last Name')}
              aria-invalid={errors.last_name ? true : undefined}
              onChange={(event) => setValues({ ...values, last_name: event.target.value })}
              className={inputClassName}
            />
          </Field>
          <Field label={t('Gender')} htmlFor="ep-gender" error={errors.gender}>
            <select
              id="ep-gender"
              value={values.gender}
              disabled={!editing}
              aria-invalid={errors.gender ? true : undefined}
              onChange={(event) => setValues({ ...values, gender: event.target.value })}
              className={cn(inputClassName, 'cursor-pointer')}
            >
              <option value="">{t('Select Gender')}</option>
              {GENDER_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {t(option.label)}
                </option>
              ))}
            </select>
          </Field>
          {editing && (
            <div>
              <button type="submit" disabled={saveInfo.isPending || uploadImage.isPending} className={saveButtonClassName}>
                {saveInfo.isPending ? <Spinner className="mx-auto size-5" /> : t('SAVE')}
              </button>
            </div>
          )}
        </div>
      </form>
    </>
  );
}

/** Email: saving sends an OTP to the new address. */
function EmailForm({ profile }: { profile: Profile }) {
  const t = useT();
  const { changeEmail, verifyEmail } = useProfileActions();
  const [editing, setEditing] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [email, setEmail] = useState(profile.email ?? '');
  const [pending, setPending] = useState<{ email: string; id?: number } | null>(null);
  const error = !submitted ? undefined : !email.trim() ? t('Please enter Email') : EMAIL_REGEX.test(email.trim()) ? undefined : t('Please enter valid Email');

  const close = () => {
    setEmail(profile.email ?? '');
    setSubmitted(false);
    setEditing(false);
  };
  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    setSubmitted(true);
    const next = email.trim();
    if (!next || !EMAIL_REGEX.test(next)) return;
    if (next.toLowerCase() === (profile.email ?? '').toLowerCase()) return close();
    changeEmail.mutate(next, {
      onSuccess: (response) => {
        if (response.change_email) setPending({ email: next, id: response.user_id });
        else void notify.toast(response.message || t('Profile updated successfully'), 'success');
      },
      onError: (err) => void notify.error(errorMessage(err)),
    });
  };

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-x-[30px] pb-[30px] lg:grid-cols-2">
      <Field label={t('Email')} htmlFor="ep-email" error={error} action={<EditToggle editing={editing} onToggle={editing ? close : () => setEditing(true)} />}>
        <input
          id="ep-email"
          type="email"
          autoComplete="email"
          value={email}
          disabled={!editing}
          placeholder={t('Email')}
          aria-invalid={error ? true : undefined}
          onChange={(event) => setEmail(event.target.value)}
          className={inputClassName}
        />
      </Field>
      {editing && (
        <div>
          <button type="submit" disabled={changeEmail.isPending} className={saveButtonClassName}>
            {changeEmail.isPending ? <Spinner className="mx-auto size-5" /> : t('SAVE')}
          </button>
        </div>
      )}
      {pending && (
        <OtpDialog
          sentTo={pending.email}
          busy={verifyEmail.isPending}
          onClose={() => setPending(null)}
          onVerify={async (otp) => {
            const response = await verifyEmail.mutateAsync({ email: pending.email, otp, id: pending.id });
            setSubmitted(false);
            setEditing(false);
            return response.message;
          }}
        />
      )}
    </form>
  );
}

/** Phone number: saving sends an OTP to the new number. */
function MobileForm({ profile }: { profile: Profile }) {
  const t = useT();
  const { changeMobile, verifyMobile } = useProfileActions();
  const [editing, setEditing] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [callingCode, setCallingCode] = useState(profile.calling_code || DEFAULT_DIAL_CODE);
  const [mobile, setMobile] = useState(profile.mobile ?? '');
  const [pending, setPending] = useState<{ callingCode: string; mobile: string; id?: number } | null>(null);
  const rule = phoneRule(callingCode);
  const error = !submitted
    ? undefined
    : !mobile
      ? t('Please enter Phone Number')
      : mobile.length < rule.min || mobile.length > rule.max
        ? rule.min === 8 && rule.max === 8
          ? t('Panama phone number must be exactly 8 digits')
          : t('Please enter a valid Phone Number')
        : undefined;

  const close = () => {
    setCallingCode(profile.calling_code || DEFAULT_DIAL_CODE);
    setMobile(profile.mobile ?? '');
    setSubmitted(false);
    setEditing(false);
  };
  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    setSubmitted(true);
    if (!mobile || mobile.length < rule.min || mobile.length > rule.max) return;
    if (mobile === profile.mobile && callingCode === profile.calling_code) return close();
    changeMobile.mutate(
      { callingCode, mobile },
      {
        onSuccess: (response) => {
          if (response.change_mobile) setPending({ callingCode, mobile, id: response.id });
          else void notify.toast(response.message || t('Profile updated successfully'), 'success');
        },
        onError: (err) => void notify.error(errorMessage(err)),
      },
    );
  };

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-x-[30px] lg:grid-cols-2">
      <Field
        label={t('Phone Number')}
        htmlFor="ep-mobile"
        error={error}
        action={<EditToggle editing={editing} onToggle={editing ? close : () => setEditing(true)} />}
      >
        <PhoneInput
          id="ep-mobile"
          value={mobile}
          onChange={setMobile}
          dialCode={callingCode}
          onDialCodeChange={setCallingCode}
          disabled={!editing}
          maxLength={rule.max}
          placeholder={t('Phone Number')}
          aria-invalid={error ? true : undefined}
          className="h-[50px] text-base disabled:bg-[#fafafa]"
        />
      </Field>
      {editing && (
        <div>
          <button type="submit" disabled={changeMobile.isPending} className={saveButtonClassName}>
            {changeMobile.isPending ? <Spinner className="mx-auto size-5" /> : t('SAVE')}
          </button>
        </div>
      )}
      {pending && (
        <OtpDialog
          sentTo={`${pending.callingCode} ${pending.mobile}`}
          busy={verifyMobile.isPending}
          onClose={() => setPending(null)}
          onVerify={async (otp) => {
            const response = await verifyMobile.mutateAsync({ calling_code: pending.callingCode, mobile: pending.mobile, otp, id: pending.id });
            setSubmitted(false);
            setEditing(false);
            return response.message;
          }}
        />
      )}
    </form>
  );
}

/** /myaccount/edit-profile — "My Profile" in the account menu (Angular: EditProfileComponent). */
export function EditProfileView() {
  const { data: profile, isPending } = useProfile();
  const hydrated = useHydrated();
  if (!hydrated || isPending || !profile) return <AccountSkeleton />;
  // Keyed by the saved values so the forms reset after a successful change.
  const key = [profile.first_name, profile.last_name, profile.gender, profile.profile_image, profile.email, profile.calling_code, profile.mobile].join('|');
  return (
    <>
      <AccountCard key={key}>
        <PersonalInfoForm profile={profile} />
        <EmailForm profile={profile} />
        <MobileForm profile={profile} />
      </AccountCard>
      <ChangePasswordCard />
    </>
  );
}
