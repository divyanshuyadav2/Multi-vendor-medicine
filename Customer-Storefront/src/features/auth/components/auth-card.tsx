'use client';

import type { ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ROUTES } from '@/config/routes';
import { useT } from '@/i18n/i18n-provider';
import { cn } from '@/lib/cn';

interface AuthCardProps {
  title: ReactNode;
  subtitle?: ReactNode;
  /** Shown under the card, e.g. "Don't have an account? Sign up". */
  footer?: ReactNode;
  /** 620px instead of 650px (Angular's forgot/reset/verify screens). */
  narrow?: boolean;
  /** Angular's OTP screens use a regular-weight title. */
  lightTitle?: boolean;
  children: ReactNode;
}

/** Logo + navy heading + bordered body shared by every sign-in/up screen. */
export function AuthCard({ title, subtitle, footer, narrow, lightTitle, children }: AuthCardProps) {
  const t = useT();
  return (
    <div className={cn('w-full', narrow ? 'max-w-[620px]' : 'max-w-[650px]')}>
      <div className="mb-[15px] flex justify-center">
        <Link href={ROUTES.home} aria-label={t('Curemedz home')}>
          <Image
            src="/images/curemedz-logo.png"
            alt="Curemedz"
            width={230}
            height={59}
            loading="eager"
            className="h-auto w-[190px] sm:w-[230px]"
          />
        </Link>
      </div>

      <div className="bg-brand-navy p-5">
        <h1 className={cn('mb-[5px] text-[25px] leading-7 tracking-[0.5px] text-white', lightTitle ? 'font-normal' : 'font-semibold')}>{title}</h1>
        {subtitle && <p className="text-sm tracking-[0.5px] text-white">{subtitle}</p>}
      </div>

      <div className="border border-t-0 border-line-soft bg-white p-[30px]">{children}</div>

      {footer && <p className="mt-2.5 text-center text-sm text-text">{footer}</p>}
    </div>
  );
}

export function AuthLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="text-[15px] text-link hover:underline">
      {children}
    </Link>
  );
}
