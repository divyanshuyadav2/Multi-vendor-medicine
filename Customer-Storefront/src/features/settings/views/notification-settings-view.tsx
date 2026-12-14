'use client';

import { useState } from 'react';
import { useSession } from '@/features/auth/session-provider';
import { requestPushPermission, savePushPreference, usePushSettings } from '@/features/notifications/push';
import { useT } from '@/i18n/i18n-provider';
import { cn } from '@/lib/cn';
import { notify } from '@/lib/notify';
import { useHydrated } from '@/lib/use-hydrated';
import { SettingsPanel } from '../components/settings-shell';

/**
 * /settings/notification (Angular: NotificationComponent). Angular's switch did
 * nothing; here it turns browser pop-ups for new CureMedz notifications on and off.
 */
export function NotificationSettingsView() {
  const t = useT();
  const hydrated = useHydrated();
  const { session } = useSession();
  const { enabled, permission } = usePushSettings(session?.userId);
  const [pending, setPending] = useState(false);
  const unsupported = permission === 'unsupported';
  const blocked = permission === 'denied';

  const onToggle = async () => {
    if (!session || pending) return;
    if (enabled) {
      savePushPreference(session.userId, false);
      void notify.toast(t('Push notifications turned off'));
      return;
    }
    setPending(true);
    const result = await requestPushPermission();
    setPending(false);
    if (result !== 'granted') {
      void notify.toast(t('Notifications are blocked for this site. Allow them in your browser settings and try again.'), 'error');
      return;
    }
    savePushPreference(session.userId, true);
    void notify.toast(t('Push notifications turned on'));
    try {
      new Notification('CureMedz', { body: t("You'll see new notifications here."), icon: '/images/logo.png' });
    } catch {
      // Some mobile browsers only allow notifications from a service worker.
    }
  };

  return (
    <SettingsPanel title={t('Notification')}>
      <div className="mt-6 flex items-center gap-6 lg:w-1/2">
        <span id="push-label" className="text-sm font-medium">
          {t('Push Notifications')}
        </span>
        <button
          type="button"
          role="switch"
          aria-checked={hydrated && enabled}
          aria-labelledby="push-label"
          aria-describedby="push-help"
          disabled={!hydrated || unsupported || pending}
          onClick={onToggle}
          className={cn(
            'relative h-3.5 w-[41px] shrink-0 cursor-pointer rounded-full transition-colors duration-400 disabled:cursor-not-allowed disabled:opacity-60',
            'focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-focus',
            enabled ? 'bg-[#fd9836]' : 'bg-[#ccc]',
          )}
        >
          <span
            aria-hidden
            className={cn(
              'absolute -bottom-[3px] -left-0.5 size-[22px] rounded-full border-2 border-[#eaeaea] transition-[translate,background-color] duration-400',
              enabled ? 'translate-x-[26px] bg-[#fd9836]' : 'bg-white',
            )}
          />
        </button>
      </div>
      <p id="push-help" className="mt-4 text-[13px] text-body">
        {!hydrated
          ? ' '
          : unsupported
            ? t("This browser doesn't support notifications.")
            : blocked
              ? t('Notifications are blocked for this site. Allow them in your browser settings and try again.')
              : t('Get a pop-up on this device when you have a new CureMedz notification, while the site is open.')}
      </p>
    </SettingsPanel>
  );
}
