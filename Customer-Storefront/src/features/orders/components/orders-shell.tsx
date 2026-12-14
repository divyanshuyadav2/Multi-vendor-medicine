'use client';

import { useEffect, useState, type ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ROUTES } from '@/config/routes';
import { LeftBar } from '@/features/account/components/account-shell';
import { useT } from '@/i18n/i18n-provider';
import { cn } from '@/lib/cn';
import { useDebounced } from '@/lib/use-debounced';

/** The tabs, in Angular's order. */
const TABS = [
  { href: ROUTES.ordersHistory, label: 'Orders' },
  { href: ROUTES.reorder, label: 'Reorders' },
  { href: ROUTES.openOrders, label: 'Open Orders' },
  { href: ROUTES.closedOrders, label: 'Closed Orders' },
  { href: ROUTES.cancelledOrders, label: 'Cancelled Orders' },
  { href: ROUTES.membershipOrders, label: 'Recurring Orders' },
  { href: ROUTES.reviewedProducts, label: 'Reviewed Products' },
];

/** /order/*: account left bar + "My Orders" card with search and tabs (Angular: OrdersHistoryComponent). */
export function OrdersShell({ children }: { children: ReactNode }) {
  const t = useT();
  const pathname = usePathname();
  return (
    <section className="min-h-[70vh] bg-[#f6f7f9] pt-10 pb-[60px] max-lg:pt-6 max-lg:pb-10">
      <div className="bs-container">
        {/* Bootstrap row: col-12 col-lg-3 + col-12 col-lg-9. */}
        <div className="-mx-[15px] flex flex-wrap">
          <div className="w-full px-[15px] max-lg:mb-4 lg:w-1/4">
            <div className="bg-white">
              <LeftBar section="orders" />
            </div>
          </div>
          <div className="w-full min-w-0 px-[15px] lg:w-3/4">
            <div className="rounded-[10px] border border-[#e6e8eb] bg-white px-5 pt-5 pb-6 shadow-[0_1px_2px_rgba(15,17,17,0.04)] max-lg:p-4 max-sm:-mx-1 max-sm:px-3">
              <div className="mb-4 flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h1 className="text-[17.5px] font-bold tracking-[0.2px] text-[#0f1111] max-lg:text-[15.5px]">{t('My Orders')}</h1>
                  <p className="mt-1 text-[13px] text-[#565959]">{t('Track, reorder, and manage your purchases')}</p>
                </div>
                <OrderSearchBox key={pathname.startsWith(ROUTES.orderSearch('')) ? 'search' : 'tabs'} />
              </div>

              <nav
                aria-label={t('Order filters')}
                className="mb-2 flex items-center gap-2 overflow-x-auto border-b border-[#e6e8eb] pb-3 [scrollbar-width:thin]"
              >
                {TABS.map((tab) => {
                  const active = pathname === tab.href;
                  return (
                    <Link
                      key={tab.href}
                      href={tab.href}
                      aria-current={active ? 'page' : undefined}
                      className={cn(
                        'inline-flex shrink-0 items-center rounded-full border px-3.5 py-2 text-[13px] font-semibold whitespace-nowrap transition-colors hover:no-underline',
                        active
                          ? 'border-[#356186] bg-[#356186] text-white hover:text-white'
                          : 'border-[#d5d9d9] bg-white text-[#0f1111] hover:border-[#356186] hover:text-[#356186]',
                      )}
                    >
                      {t(tab.label)}
                    </Link>
                  );
                })}
              </nav>

              <div className="min-h-[320px] pt-2">{children}</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/** "Search All Orders": typing opens the search results (Angular navigated on every key). */
function OrderSearchBox() {
  const t = useT();
  const router = useRouter();
  const pathname = usePathname();
  const current = pathname.startsWith(ROUTES.orderSearch('')) ? decodeURIComponent(pathname.slice(ROUTES.orderSearch('').length)) : '';
  const [keyword, setKeyword] = useState(current);
  const debounced = useDebounced(keyword.trim());

  useEffect(() => {
    if (!debounced || debounced === current) return;
    // From a tab, open the results as a new page (Back returns to the tab); while on the results, just update them.
    if (current) router.replace(ROUTES.orderSearch(debounced));
    else router.push(ROUTES.orderSearch(debounced));
  }, [debounced, current, router]);

  return (
    <form
      role="search"
      onSubmit={(event) => {
        event.preventDefault();
        if (keyword.trim()) router.push(ROUTES.orderSearch(keyword.trim()));
      }}
      className="flex w-full items-stretch overflow-hidden rounded-lg border border-[#d5d9d9] bg-white focus-within:border-[#356186] focus-within:shadow-[0_0_0_3px_rgba(53,97,134,0.15)] lg:max-w-[340px]"
    >
      <input
        type="search"
        value={keyword}
        onChange={(event) => setKeyword(event.target.value)}
        placeholder={t('Search All Orders')}
        aria-label={t('Search All Orders')}
        className="h-10 min-w-0 flex-1 bg-transparent px-3 text-[13.5px] text-[#0f1111] outline-none"
      />
      <button type="submit" aria-label={t('Search')} className="grid w-11 shrink-0 cursor-pointer place-items-center bg-[#356186] hover:bg-[#2a4d6c]">
        <Image src="/images/icons/loupe.svg" alt="" width={16} height={16} className="brightness-0 invert" />
      </button>
    </form>
  );
}
