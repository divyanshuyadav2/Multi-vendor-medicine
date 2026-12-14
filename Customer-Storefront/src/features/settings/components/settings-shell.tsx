'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ROUTES } from '@/config/routes';
import { useT } from '@/i18n/i18n-provider';
import { cn } from '@/lib/cn';

const TOPICS = [
  { href: ROUTES.notificationSettings, label: 'Notifications Settings' },
  { href: ROUTES.languageSettings, label: 'Language' },
];

/** Settings frame: heading, "Settings Topics" box and the page (Angular: SettingsComponent, .prf-sec). */
export function SettingsShell({ children }: { children: ReactNode }) {
  const t = useT();
  const pathname = usePathname();
  return (
    <section className="py-[60px] max-lg:py-8">
      <div className="bs-container">
        <h1 className="mb-5 text-[17px] leading-6 font-semibold">{t('Settings')}</h1>
        {/* Bootstrap row: col-12 col-lg-3 + col-12 col-lg-9. */}
        <div className="-mx-[15px] flex flex-wrap">
          <div className="w-full px-[15px] max-lg:mb-4 lg:w-1/4">
            {/* Phones and tablets: the topics as pills above the page. */}
            <ul aria-label={t('Settings Topics')} className="flex gap-2 overflow-x-auto [scrollbar-width:none] lg:hidden">
              {TOPICS.map((topic) => {
                const active = pathname.startsWith(topic.href);
                return (
                  <li key={topic.href} className="shrink-0">
                    <Link
                      href={topic.href}
                      aria-current={active ? 'page' : undefined}
                      className={cn(
                        'flex h-10 items-center rounded-full border px-4 text-sm font-medium whitespace-nowrap hover:no-underline',
                        active ? 'border-[#346186] bg-[#346186] text-white hover:text-white' : 'border-[#d5d9d9] bg-white text-[#393939] hover:text-[#346186]',
                      )}
                    >
                      {t(topic.label)}
                    </Link>
                  </li>
                );
              })}
            </ul>
            <nav aria-label={t('Settings Topics')} className="overflow-hidden rounded-t-[5px] border border-[#e2e2e2] max-lg:hidden">
              <h2 className="bg-[#e2e2e2] px-[15px] py-2.5 text-[15px] leading-6 font-semibold">{t('Settings Topics')}</h2>
              <ul>
                {TOPICS.map((topic) => {
                  const active = pathname.startsWith(topic.href);
                  return (
                    <li key={topic.href}>
                      <Link
                        href={topic.href}
                        aria-current={active ? 'page' : undefined}
                        className={cn(
                          'block px-[15px] py-2.5 text-[15px] leading-5 text-[#393939] hover:bg-[#fbf8f4] hover:text-[#346186] hover:no-underline',
                          active && 'bg-[#fbf8f4] text-[#346186]',
                        )}
                      >
                        {t(topic.label)}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>
          </div>
          <div className="w-full min-w-0 px-[15px] lg:w-3/4">{children}</div>
        </div>
      </div>
    </section>
  );
}

/** The bordered panel each settings page sits in (Angular: .prf-bx + .py-h). */
export function SettingsPanel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="rounded border border-[#e2e2e2] p-[15px]">
      <h2 className="mb-[15px] border-b border-[#e2e2e2] pb-2.5 text-[15px] font-bold">{title}</h2>
      {children}
    </div>
  );
}
