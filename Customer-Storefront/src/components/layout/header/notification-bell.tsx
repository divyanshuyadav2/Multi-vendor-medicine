'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import Image from 'next/image';
import { BellOff } from 'lucide-react';
import { Avatar } from '@/components/ui/avatar';
import { DialogShell } from '@/components/ui/dialog-shell';
import { CloseButton } from '@/components/ui/drawer';
import { Spinner } from '@/components/ui/spinner';
import { ROUTES } from '@/config/routes';
import { useSession } from '@/features/auth/session-provider';
import { groupNotifications, type AppNotification } from '@/features/notifications/api';
import { PushNotifier } from '@/features/notifications/components/push-notifier';
import { useMarkNotificationsSeen, useNotifications } from '@/features/notifications/hooks';
import { useT } from '@/i18n/i18n-provider';
import { cn } from '@/lib/cn';
import { timeAgo } from '@/lib/format';
import { headerActionClassName } from './header-action';

/** Bell (Angular's image, dot included) + slide-down panel (Angular: HeaderNotificationComponent). */
export function NotificationBell() {
  const t = useT();
  const router = useRouter();
  const pathname = usePathname();
  const { session } = useSession();
  const [open, setOpen] = useState(false);
  const { data, isLoading, refetch } = useNotifications();
  const markSeen = useMarkNotificationsSeen();
  const unread = data?.unreadCount ?? 0;

  const toggle = () => {
    if (!session) {
      router.push(`${ROUTES.login}?returnUrl=${encodeURIComponent(pathname)}`);
      return;
    }
    if (!open) void refetch();
    setOpen(!open);
  };

  const close = () => {
    setOpen(false);
    // Opening the panel counts as seeing them.
    markSeen();
  };

  return (
    <>
      {session && <PushNotifier />}
      <button
        type="button"
        onClick={toggle}
        aria-label={unread > 0 ? `${t('Notifications')} (${t('Unread notifications')}: ${unread})` : t('Notifications')}
        aria-expanded={open}
        className={headerActionClassName}
      >
        <Image src="/images/icons/notification.png" alt="" width={27} height={29} className="h-[29px] w-[27px]" />
      </button>

      <DialogShell
        open={open && session !== null}
        onClose={close}
        label={t('Notifications')}
        className={cn(
          'top-[70px] right-4 left-auto flex max-h-[calc(100dvh-90px)] w-[380px] max-w-[calc(100vw-32px)] flex-col rounded-xl shadow-2xl backdrop:bg-black/15',
          'transition-[translate,opacity,overlay,display] transition-discrete duration-300',
          '-translate-y-4 opacity-0 open:translate-y-0 open:opacity-100 starting:open:-translate-y-4 starting:open:opacity-0',
        )}
      >
        <div className="flex items-center justify-between px-5 pt-4 pb-2">
          <h2 className="text-xl font-bold">{t('Notifications')}</h2>
          <CloseButton onClick={close} />
        </div>
        <div className="flex-1 overflow-y-auto pb-2">{open && <NotificationList items={data?.items} loading={isLoading} onNavigate={close} />}</div>
      </DialogShell>
    </>
  );
}

function NotificationList({ items, loading, onNavigate }: { items: AppNotification[] | undefined; loading: boolean; onNavigate: () => void }) {
  const t = useT();

  if (!items?.length) {
    return loading ? (
      <div className="flex justify-center py-10">
        <Spinner className="size-6 text-brand-orange" />
        <span className="sr-only">{t('Loading...')}</span>
      </div>
    ) : (
      <div className="px-8 py-10 text-center">
        <BellOff className="mx-auto size-10 text-neutral-400" aria-hidden />
        <p className="mt-3 font-semibold">{t('No notifications yet')}</p>
        <p className="mt-1 text-sm text-neutral-600">{t('Follow stores to hear about their new products and offers.')}</p>
      </div>
    );
  }

  return groupNotifications(items).map((group) => (
    <section key={group.label} aria-label={t(group.label)}>
      <h3 className="px-5 pt-3 pb-1 text-[15px] font-bold">{t(group.label)}</h3>
      <ul>
        {group.items.map((item, index) => (
          <li key={item.id ?? `${item.created_at}-${index}`}>
            <NotificationRow item={item} onNavigate={onNavigate} />
          </li>
        ))}
      </ul>
    </section>
  ));
}

function NotificationRow({ item, onNavigate }: { item: AppNotification; onNavigate: () => void }) {
  const t = useT();
  const body = (
    <>
      <Avatar src={item.image} name={item.store_name} className="size-11" />
      <p className="flex-1 text-sm leading-snug">
        {item.store_name && <strong>{item.store_name} </strong>}
        {item.message} <span className="text-neutral-500">{t(timeAgo(item.created_at))}</span>
      </p>
      {!item.is_read && <span aria-label={t('unread')} className="size-2 shrink-0 rounded-full bg-brand-blue" />}
    </>
  );
  const className = cn('flex items-center gap-3 px-5 py-2.5', !item.is_read && 'bg-blue-50/60');

  return item.link ? (
    <Link href={item.link} onClick={onNavigate} className={cn(className, 'hover:bg-neutral-100')}>
      {body}
    </Link>
  ) : (
    <div className={className}>{body}</div>
  );
}
