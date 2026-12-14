'use client';

import Image from 'next/image';
import Link from 'next/link';
import { ROUTES } from '@/config/routes';
import { cmsPageKey, isLinkableCmsPage } from '@/features/cms/api';
import { useCmsPages } from '@/features/cms/hooks';
import { useT } from '@/i18n/i18n-provider';
import { SOCIAL_LINKS, STATIC_FOOTER_COLUMNS, type FooterColumn } from './footer-links';

const linkClassName = 'text-sm font-medium tracking-[0.5px] text-footer-text';

/** Site footer (Angular: FooterComponent). */
export function SiteFooter() {
  const t = useT();
  const { data: cmsPages = [] } = useCmsPages();

  // "Get to Know Us" is managed in the admin CMS (only served to signed-in users).
  const cmsColumn: FooterColumn = {
    title: 'Get to Know Us',
    links: cmsPages.filter(isLinkableCmsPage).map((page) => ({ label: page.title, href: ROUTES.cmsPage(cmsPageKey(page)) })),
  };

  return (
    <footer className="bg-panel-dark text-white">
      <div className="grid bs-container gap-6 py-4 md:grid-cols-2 md:pt-[60px] md:pb-8 lg:grid-cols-[2fr_2fr_3fr_2fr_3fr]">
        <FooterColumnView column={cmsColumn} translateLabels={false} />
        {STATIC_FOOTER_COLUMNS.map((column) => (
          <FooterColumnView key={column.title} column={column} />
        ))}
        <div>
          <h2 className="mb-2.5 text-[17px] leading-7 font-semibold">{t('Download App')}</h2>
        </div>
      </div>

      <div className="border-t border-footer-divider">
        <div className="flex bs-container flex-wrap items-center justify-between gap-4 py-4">
          <ul className="flex items-center gap-2.5">
            {SOCIAL_LINKS.map((social) => {
              const icon = <Image src={social.icon} alt={social.label} width={social.width} height={social.height} />;
              return (
                <li key={social.label}>
                  {social.href ? (
                    <a href={social.href} target="_blank" rel="noopener noreferrer">
                      {icon}
                    </a>
                  ) : (
                    icon
                  )}
                </li>
              );
            })}
          </ul>
          <p className="text-[13px] leading-[15px] tracking-[0.5px]">©{t('2026 Copyright Curemedz. All Rights Reserved')}</p>
          <Image src="/images/payment-icon.png" alt={t('Accepted payment methods')} width={202} height={38} />
        </div>
      </div>
    </footer>
  );
}

function FooterColumnView({ column, translateLabels = true }: { column: FooterColumn; translateLabels?: boolean }) {
  const t = useT();
  const label = (text: string) => (translateLabels ? t(text) : text);

  return (
    <section>
      <h2 className="mb-2.5 text-[17px] leading-7 font-semibold">{t(column.title)}</h2>
      {column.links.length > 0 && (
        <ul className="space-y-2.5 border border-footer-divider bg-[#11161d] p-2.5 md:border-0 md:bg-transparent md:p-0">
          {column.links.map((link) => (
            <li key={link.label}>
              {link.href ? (
                <Link href={link.href} className={`${linkClassName} hover:text-brand-orange`}>
                  {label(link.label)}
                </Link>
              ) : (
                <span className={linkClassName}>{label(link.label)}</span>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
