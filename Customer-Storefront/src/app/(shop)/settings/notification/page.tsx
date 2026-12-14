import type { Metadata } from 'next';
import { NotificationSettingsView } from '@/features/settings/views/notification-settings-view';

export const metadata: Metadata = { title: 'Notification Settings', robots: { index: false } };

/** /settings/notification */
export default function Page() {
  return <NotificationSettingsView />;
}
