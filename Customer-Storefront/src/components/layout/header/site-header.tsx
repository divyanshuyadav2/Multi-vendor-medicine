'use client';

import { useState } from 'react';
import Image from 'next/image';
import { ChevronDown, MapPin } from 'lucide-react';
import Link from 'next/link';
import { ROUTES } from '@/config/routes';
import { LocationDrawer } from '@/features/location/components/location-drawer';
import { useLocationStore } from '@/features/location/store';
import { useT } from '@/i18n/i18n-provider';
import { cn } from '@/lib/cn';
import { AccountDrawer } from './account-drawer';
import { CartLink } from './cart-link';
import { headerActionClassName, headerIconClassName } from './header-action';
import { LanguageMenu } from './language-menu';
import { LeftSidebar } from './left-sidebar';
import { NotificationBell } from './notification-bell';
import { SearchBar } from './search-bar';

type Panel = 'menu' | 'account' | 'location' | null;

/**
 * Storefront header (Angular: NewHeaderComponent). Sticks to the top while
 * scrolling. Below 770px account/orders/language/location are reached from
 * the menu drawer, as in Angular.
 */
export function SiteHeader() {
  const t = useT();
  const [panel, setPanel] = useState<Panel>(null);
  const city = useLocationStore((state) => state.location.city);
  const close = () => setPanel(null);

  return (
    <>
      {/*
        Angular layout: ≤480px two rows (search below); 481–769px one row without
        city/language/account/orders; ≥770px everything. Spacing copied from Angular.
      */}
      <header className="sticky top-0 z-40 bg-header text-white">
        <div className="flex flex-wrap items-center pt-2 pr-1 pb-2 min-[481px]:h-[60px] min-[481px]:flex-nowrap min-[481px]:pt-0 min-[481px]:pr-6 min-[481px]:pb-0">
          <button
            type="button"
            onClick={() => setPanel('menu')}
            aria-label={t('Menu')}
            className="grid h-11 w-[60px] shrink-0 cursor-pointer place-items-center"
          >
            <Image src="/images/icons/menu-white.svg" alt="" width={24} height={24} className="size-6" />
          </button>
          <Link href={ROUTES.home} aria-label={t('Curemedz home')} className="ml-2 shrink-0">
            <Image src="/images/curemedz-logo.png" alt="Curemedz" width={150} height={39} loading="eager" className="h-[36px] w-auto rounded bg-white px-2 py-0.5" />
          </Link>
          <button
            type="button"
            onClick={() => setPanel('location')}
            aria-label={`${t('Choose location')}: ${city}`}
            // Fixed width so the search box starts at the same place whatever the city name's length.
            className={cn(headerActionClassName, 'ml-7 hidden h-[60px] w-[139px] min-[770px]:flex')}
          >
            <Image src="/images/icons/city-location.svg" alt="" width={24} height={24} className={headerIconClassName} />
            <span className="line-clamp-2 min-w-0 flex-1 text-center leading-5 break-words">{city}</span>
          </button>

          <div className="ml-auto flex shrink-0 items-center gap-[14px] min-[481px]:order-last min-[481px]:ml-[14px] min-[770px]:gap-5">
            <span className="hidden items-center gap-5 min-[770px]:flex">
              {/* Angular's language chevron sits in its 20px right padding, flush with Account. */}
              <span className="-mr-5">
                <LanguageMenu />
              </span>
              <button type="button" onClick={() => setPanel('account')} className={headerActionClassName}>
                <Image src="/images/icons/account.svg" alt="" width={24} height={24} className={headerIconClassName} />
                {t('Account')}
              </button>
              <Link href={ROUTES.ordersHistory} className={headerActionClassName}>
                <Image src="/images/icons/order.png" alt="" width={24} height={24} className={headerIconClassName} />
                {t('Orders')}
              </Link>
            </span>
            <NotificationBell />
            <CartLink />
          </div>

          <SearchBar className="mx-[3px] mt-2.5 basis-full min-[481px]:mx-0 min-[481px]:mt-0 min-[481px]:ml-10 min-[481px]:min-w-0 min-[481px]:basis-auto min-[481px]:flex-1 min-[770px]:ml-[13px]" />
        </div>
        {/* Below 770px the city button is hidden: a slim "Deliver to" bar opens the same location picker. */}
        <button
          type="button"
          onClick={() => setPanel('location')}
          aria-label={`${t('Choose location')}: ${city}`}
          className="flex w-full cursor-pointer items-center gap-1.5 bg-[#153450] px-3 py-2 text-left text-[13px] text-white/85 min-[770px]:hidden"
        >
          <MapPin className="size-4 shrink-0 text-brand-orange" aria-hidden />
          <span className="truncate">
            {t('Deliver to')} <strong className="font-semibold text-white">{city}</strong>
          </span>
          <ChevronDown className="ml-auto size-4 shrink-0 text-white/70" aria-hidden />
        </button>
      </header>

      <LeftSidebar open={panel === 'menu'} onClose={close} />
      <AccountDrawer open={panel === 'account'} onClose={close} />
      <LocationDrawer open={panel === 'location'} onClose={close} />
    </>
  );
}
