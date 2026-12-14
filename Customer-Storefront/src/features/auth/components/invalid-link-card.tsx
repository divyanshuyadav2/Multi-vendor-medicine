'use client';

import { ROUTES } from '@/config/routes';
import { useT } from '@/i18n/i18n-provider';
import { AuthCard, AuthLink } from './auth-card';

/** Shown when an encrypted /verify-email or /reset-password token can't be read. `retryLabel` is an English key. */
export function InvalidLinkCard({ retryHref, retryLabel }: { retryHref: string; retryLabel: string }) {
  const t = useT();
  return (
    <AuthCard
      title={t('This link is invalid or has expired')}
      subtitle={t('It may have been copied incorrectly or already used.')}
      footer={<AuthLink href={ROUTES.login}>{t('Back to Sign in')}</AuthLink>}
    >
      <p className="text-[15px] text-ink">
        {t('Please')} <AuthLink href={retryHref}>{t(retryLabel)}</AuthLink> {t('to get a new one.')}
      </p>
    </AuthCard>
  );
}
