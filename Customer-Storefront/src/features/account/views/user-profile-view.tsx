'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ROUTES } from '@/config/routes';
import { useT } from '@/i18n/i18n-provider';
import { titleCase } from '@/lib/format';
import { useHydrated } from '@/lib/use-hydrated';
import { profileImageUrl, profileInitial } from '../api';
import { ChangePasswordCard } from '../components/change-password-card';
import { AccountCard, CardHead, InfoRow, PencilLink, ProfileAvatar } from '../components/profile-parts';
import { useProfile } from '../hooks';

export function AccountSkeleton() {
  return (
    <div aria-busy className="space-y-[15px]">
      <div className="h-[400px] animate-pulse rounded border border-[#e2e2e2] bg-neutral-50" />
      <div className="h-24 animate-pulse rounded border border-[#e2e2e2] bg-neutral-50" />
    </div>
  );
}

/** /myaccount/user-profile — read-only profile (Angular: UserProfileComponent). */
export function UserProfileView() {
  const t = useT();
  const router = useRouter();
  const { data: profile, isPending } = useProfile();
  const [imageFailed, setImageFailed] = useState(false);
  const hydrated = useHydrated();
  if (!hydrated || isPending || !profile) return <AccountSkeleton />;

  return (
    <>
      <AccountCard>
        <CardHead title={t('Personal Information')} action={<PencilLink onClick={() => router.push(ROUTES.editProfile)}>{t('Edit')}</PencilLink>} />
        <InfoRow label={t('Profile Picture')} className="mt-[15px]">
          <ProfileAvatar image={imageFailed ? null : profileImageUrl(profile)} initial={profileInitial(profile)} onError={() => setImageFailed(true)} />
        </InfoRow>
        <InfoRow label={t('Full Name')}>{profile.full_name || [profile.first_name, profile.last_name].filter(Boolean).join(' ')}</InfoRow>
        <InfoRow label={t('Gender')}>{titleCase(profile.gender ?? '')}</InfoRow>
        <InfoRow label={t('Email Address')}>{profile.email}</InfoRow>
        <InfoRow label={t('Phone Number')} className="mb-0">
          {profile.calling_code} {profile.mobile}
        </InfoRow>
      </AccountCard>
      <ChangePasswordCard />
    </>
  );
}
