'use client';

import { useState } from 'react';
import { Select } from '@/components/ui/input';
import type { Language } from '@/i18n/config';
import { useI18n } from '@/i18n/i18n-provider';
import { notify } from '@/lib/notify';
import { SettingsPanel } from '../components/settings-shell';

/** Each language named in itself, as in the header's language menu. */
const OPTIONS: { code: Language; name: string; label: string }[] = [
  { code: 'en', name: 'English', label: 'English - EN' },
  { code: 'es', name: 'Español', label: 'Español - ES' },
];

/**
 * /settings/language (Angular: LanguageComponent). Angular only listed English
 * and its buttons did nothing; here Save switches the site's language, like
 * the header menu.
 */
export function LanguageSettingsView() {
  const { t, language, setLanguage } = useI18n();
  const [choice, setChoice] = useState<Language>(language);
  const current = OPTIONS.find((option) => option.code === language) ?? OPTIONS[0];

  const onSave = async () => {
    // In the new language, since the page switches with it.
    const done = choice === language ? t('Language updated') : ((await setLanguage(choice))['Language updated'] ?? 'Language updated');
    void notify.toast(done);
  };

  return (
    <SettingsPanel title={t('Language')}>
      <div className="lg:w-1/2">
        <p className="mb-4 text-sm font-medium">
          {current.label}
          {current.code === 'en' && ` (${t('Default Language')})`}
        </p>
        <label htmlFor="settings-language" className="mb-1 block text-[13px] font-medium">
          {t('Select your language')}
        </label>
        <Select id="settings-language" value={choice} onChange={(event) => setChoice(event.target.value as Language)} className="h-[38px] py-1.5 text-sm">
          {OPTIONS.map((option) => (
            <option key={option.code} value={option.code}>
              {option.name}
            </option>
          ))}
        </Select>
        <div className="mt-6 flex items-center gap-4">
          <button
            type="button"
            onClick={() => setChoice(language)}
            disabled={choice === language}
            className="cursor-pointer text-sm font-medium text-ink hover:underline disabled:cursor-default disabled:no-underline disabled:opacity-50"
          >
            {t('Cancel')}
          </button>
          <button
            type="button"
            onClick={() => void onSave()}
            className="cursor-pointer rounded-[2.5px] bg-linear-to-t from-brand-orange-dark to-brand-orange-light px-2.5 py-1 text-sm font-semibold text-white hover:from-brand-orange hover:to-brand-orange"
          >
            {t('Save Changes')}
          </button>
        </div>
      </div>
    </SettingsPanel>
  );
}
