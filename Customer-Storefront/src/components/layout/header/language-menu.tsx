'use client';

import Image from 'next/image';
import { Globe } from 'lucide-react';
import { Menu } from '@/components/ui/menu';
import { LANGUAGES } from '@/i18n/config';
import { useI18n } from '@/i18n/i18n-provider';
import { headerActionClassName } from './header-action';

const LABELS = {
  en: { short: 'Eng', full: 'English - EN' },
  es: { short: 'Español', full: 'Español - ES' },
} as const;

export function LanguageMenu() {
  const { t, language, setLanguage } = useI18n();

  return (
    <Menu
      triggerLabel={t('Change language')}
      triggerClassName={headerActionClassName}
      align="start"
      trigger={
        <>
          <Globe className="size-6" strokeWidth={1.75} aria-hidden />
          <span className="ml-0.5">{LABELS[language].short}</span>
          <Image src="/images/icons/dropdownIconWhite.png" alt="" width={14} height={14} className="size-3.5" />
        </>
      }
      items={LANGUAGES.map((code) => ({
        key: code,
        label: LABELS[code].full,
        selected: code === language,
        onSelect: () => {
          if (code !== language) void setLanguage(code);
        },
      }))}
    />
  );
}
