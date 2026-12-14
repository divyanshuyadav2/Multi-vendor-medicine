'use client';

import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import { Bell, Headset, Languages, ListChecks, LogIn, LogOut, Package, RotateCcw, Settings, Store, User } from 'lucide-react';
import { Avatar } from '@/components/ui/avatar';
import { CloseButton, Drawer } from '@/components/ui/drawer';
import { Spinner } from '@/components/ui/spinner';
import { ROUTES } from '@/config/routes';
import { profileImageUrl } from '@/features/account/api';
import { useProfile } from '@/features/account/hooks';
import { useSession } from '@/features/auth/session-provider';
import { useT } from '@/i18n/i18n-provider';
import { useCategoryTree } from '@/features/catalog/hooks';
import { HOVER_QUERY, useMediaQuery } from '@/lib/use-media-query';
import { CategoryFlyoutList, CategoryFlyoutPanels, type CategoryPath } from './category-flyouts';
import { CategoryTreeNav } from './category-tree-nav';
import { useSignOut } from './use-sign-out';

const ACCOUNT_LINKS = [
  { href: ROUTES.editProfile, label: 'My Account', icon: User },
  { href: ROUTES.notificationSettings, label: 'Notifications', icon: Bell },
  { href: ROUTES.ordersHistory, label: 'My Orders', icon: Package },
  { href: ROUTES.reorder, label: 'Reorder Items', icon: RotateCcw },
  { href: ROUTES.followedStores, label: 'Following', icon: Store },
  { href: ROUTES.shoppingList, label: 'Shopping Lists', icon: ListChecks },
] as const;

const SETTINGS_LINKS: { href?: string; label: string; icon: typeof Settings }[] = [
  { href: ROUTES.notificationSettings, label: 'Settings', icon: Settings },
  { label: 'Customer Service', icon: Headset },
  { href: ROUTES.languageSettings, label: 'Language', icon: Languages },
];

// Angular: .accSectn li (33px rows, 10px apart, 31px icon slot).
const itemClassName =
  'flex h-[33px] w-full cursor-pointer items-center text-left text-sm tracking-[0.5px] text-[#393939] hover:text-brand-orange disabled:opacity-60';
const iconSlotClassName = 'mr-2.5 grid h-[33px] w-[31px] shrink-0 place-items-center';

/** Hamburger menu drawer (Angular: LeftSidebarComponent). */
export function LeftSidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useT();
  const { session } = useSession();
  const { data: profile } = useProfile();
  const firstName = profile?.first_name ?? session?.userName.split(' ')[0] ?? '';
  // Mouse on a wide screen: Angular's hover fly-outs. Touch / narrow: drill-down list.
  const flyouts = useMediaQuery(`${HOVER_QUERY} and (min-width: 1024px)`);
  const categories = useCategoryTree({ enabled: open && flyouts });
  const [path, setPath] = useState<CategoryPath>([]);
  const closeFlyouts = () => setPath([]);
  const close = () => {
    closeFlyouts();
    onClose();
  };
  const { signOut, pending } = useSignOut(close);

  return (
    <Drawer open={open} onClose={close} label={t('Main menu')} side="left" className="overflow-visible">
      {/* The page beside the open panels: pointing at it closes them (Angular). */}
      {path.length > 0 && <div aria-hidden className="absolute top-0 left-full h-dvh w-screen" onMouseEnter={closeFlyouts} onClick={close} />}
      <div className="flex h-[90px] shrink-0 items-center bg-[#232f3e] p-[15px] text-white">
        <span className="grid size-[60px] shrink-0 place-items-center rounded-full border border-[#eee]">
          <Avatar src={profileImageUrl(profile)} name={firstName} className="size-[58px] bg-brand-orange text-lg font-semibold" />
        </span>
        <span className="min-w-0 flex-1 truncate pl-2.5 text-[17px] leading-5">
          {t('Hello')} {firstName}
        </span>
        <CloseButton onClick={close} className="size-10 rounded-none text-white hover:bg-transparent [&_svg]:size-10 [&_svg]:stroke-1" />
      </div>

      <nav aria-label={t('Main menu')} className="flex-1 overflow-y-auto pt-[18px]">
        <Section title="CureMedz" onHover={closeFlyouts}>
          {ACCOUNT_LINKS.map((link) => (
            <li key={link.label}>
              <Link href={link.href} onClick={close} className={itemClassName}>
                <span className={iconSlotClassName}>
                  <link.icon className="size-[22px]" strokeWidth={1.5} aria-hidden />
                </span>
                {t(link.label)}
              </Link>
            </li>
          ))}
        </Section>

        <section className="mx-6 border-b border-[#f3f3f3] py-[17px]">
          <h2 className="mb-[17px] text-base leading-7 font-medium text-text" onMouseEnter={closeFlyouts}>
            {t('Categories')}
          </h2>
          {flyouts ? (
            <CategoryFlyoutList roots={categories.data} loading={categories.isPending} path={path} onPathChange={setPath} onNavigate={close} />
          ) : (
            // Remount per opening so the drill-down starts at the top level again.
            <CategoryTreeNav key={String(open)} enabled={open} onNavigate={close} />
          )}
        </section>

        <Section title={t('Help & Settings')} onHover={closeFlyouts}>
          {SETTINGS_LINKS.map((link) =>
            link.href ? (
              <li key={link.label}>
                <Link href={link.href} onClick={close} className={itemClassName}>
                  <span className={iconSlotClassName}>
                    <link.icon className="size-[22px]" strokeWidth={1.5} aria-hidden />
                  </span>
                  {t(link.label)}
                </Link>
              </li>
            ) : (
              // Angular shows this entry but it has no destination yet.
              <li key={link.label} className={`${itemClassName} cursor-default hover:text-[#393939]`}>
                <span className={iconSlotClassName}>
                  <link.icon className="size-[22px]" strokeWidth={1.5} aria-hidden />
                </span>
                {t(link.label)}
              </li>
            ),
          )}
          <li>
            {session ? (
              <button type="button" onClick={signOut} disabled={pending} className={itemClassName}>
                <span className={iconSlotClassName}>
                  <LogOut className="size-[22px]" strokeWidth={1.5} aria-hidden />
                </span>
                {t('Sign Out')}
                {pending && <Spinner className="ml-auto size-4" />}
              </button>
            ) : (
              <Link href={ROUTES.login} onClick={close} className={itemClassName}>
                <span className={iconSlotClassName}>
                  <LogIn className="size-[22px]" strokeWidth={1.5} aria-hidden />
                </span>
                {t('Sign In')}
              </Link>
            )}
          </li>
        </Section>
      </nav>
      <CategoryFlyoutPanels path={path} onPathChange={setPath} onNavigate={close} />
    </Drawer>
  );
}

function Section({ title, onHover, children }: { title: string; onHover?: () => void; children: ReactNode }) {
  return (
    <section onMouseEnter={onHover} className="mx-6 border-b border-[#f3f3f3] py-[17px] last:border-b-0">
      <h2 className="mb-[17px] text-base leading-7 font-medium text-text">{title}</h2>
      <ul className="[&>li]:mb-2.5 [&>li:last-child]:mb-0">{children}</ul>
    </section>
  );
}
