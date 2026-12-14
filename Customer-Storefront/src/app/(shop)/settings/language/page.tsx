import type { Metadata } from 'next';
import { LanguageSettingsView } from '@/features/settings/views/language-settings-view';

export const metadata: Metadata = { title: 'Language Settings', robots: { index: false } };

/** /settings/language */
export default function Page() {
  return <LanguageSettingsView />;
}
