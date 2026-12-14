import { SettingsShell } from '@/features/settings/components/settings-shell';

/** /settings/* (signed-in only, see proxy): heading + "Settings Topics" box. */
export default function SettingsLayout({ children }: LayoutProps<'/settings'>) {
  return <SettingsShell>{children}</SettingsShell>;
}
