'use client';

import Link from 'next/link';
import { CircleHelp, ListChecks, LogIn, LogOut, Package, Store, User } from 'lucide-react';
import { CloseButton, Drawer } from '@/components/ui/drawer';
import { Avatar } from '@/components/ui/avatar';
import { Spinner } from '@/components/ui/spinner';
import { ROUTES } from '@/config/routes';
import { profileImageUrl } from '@/features/account/api';
import { useProfile } from '@/features/account/hooks';
import { useSession } from '@/features/auth/session-provider';
import { useT } from '@/i18n/i18n-provider';
import { titleCase } from '@/lib/format';
import { useSignOut } from './use-sign-out';

const LINKS = [
  { href: ROUTES.editProfile, label: 'My Profile', icon: User },
  { href: ROUTES.shoppingList, label: 'My Shopping lists', icon: ListChecks },
  { href: ROUTES.ordersHistory, label: 'My Orders', icon: Package },
  { href: ROUTES.followedStores, label: 'Following', icon: Store },
] as const;

/** Right-hand account panel (Angular: NewHeaderAccountComponent). */
export function AccountDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useT();
  const { session } = useSession();
  const { data: profile } = useProfile();
  const { signOut, pending } = useSignOut(onClose);

  const name = session ? session.userName || profile?.full_name || profile?.first_name : t('Account');

  return (
    <Drawer open={open} onClose={onClose} label={t('Account menu')} side="right">
      {/* Angular: white header, 44px navy avatar, 20px title, 40px dark close icon. */}
      <div className="flex shrink-0 items-center justify-between gap-3 px-6 pt-6 pb-6">
        <div className="flex min-w-0 items-center">
          <Avatar src={profileImageUrl(profile)} name={profile?.first_name || (session ? name : '')} className="size-11 text-base font-semibold" />
          <span className="truncate pl-2.5 text-xl font-medium text-text">{titleCase(name)}</span>
        </div>
        <CloseButton onClick={onClose} className="size-10 rounded-none text-text hover:bg-transparent [&_svg]:size-8 [&_svg]:stroke-[1.5]" />
      </div>

      <nav aria-label={t('Account')} className="flex-1 overflow-y-auto">
        <ul>
          {LINKS.map((link) => (
            <li key={link.href}>
              <Link href={link.href} onClick={onClose} className={itemClassName}>
                <link.icon className="size-[18px]" aria-hidden />
                {t(link.label)}
              </Link>
            </li>
          ))}
          <li>
            {/* Angular shows Help without a destination; it only closes the panel. */}
            <button type="button" onClick={onClose} className={itemClassName}>
              <CircleHelp className="size-[18px]" aria-hidden />
              {t('Help')}
            </button>
          </li>
          <li>
            {session ? (
              <button type="button" onClick={signOut} disabled={pending} className={itemClassName}>
                <LogOut className="size-[18px]" aria-hidden />
                {t('Sign Out')}
                {pending && <Spinner className="ml-auto size-4" />}
              </button>
            ) : (
              <Link href={ROUTES.login} onClick={onClose} className={itemClassName}>
                <LogIn className="size-[18px]" aria-hidden />
                {t('Sign In')}
              </Link>
            )}
          </li>
        </ul>
      </nav>
    </Drawer>
  );
}

// Angular: 52px rows, 18px icon, label 16px to its right, black text.
const itemClassName = 'flex h-[52px] w-full cursor-pointer items-center gap-4 px-6 text-left text-sm text-black hover:text-brand-orange disabled:opacity-60';
