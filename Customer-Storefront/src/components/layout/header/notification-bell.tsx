'use client';

import { useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import Image from 'next/image';
import { BellOff, X } from 'lucide-react';
import { Avatar } from '@/components/ui/avatar';
import { DialogShell } from '@/components/ui/dialog-shell';
import { CloseButton } from '@/components/ui/drawer';
import { Spinner } from '@/components/ui/spinner';
import { ROUTES } from '@/config/routes';
import { useSession } from '@/features/auth/session-provider';
import { groupNotifications, type AppNotification } from '@/features/notifications/api';
import { PushNotifier } from '@/features/notifications/components/push-notifier';
import { useDeleteNotification, useLiveNotifications, useMarkAllNotificationsRead, useMarkNotificationRead } from '@/features/notifications/hooks';
import { isInternalPath, isWebUrl } from '@/features/notifications/links';
import { relativeTime } from '@/features/notifications/relative-time';
import { useI18n, useT } from '@/i18n/i18n-provider';
import { cn } from '@/lib/cn';
import { headerActionClassName } from './header-action';

/** The badge text: nothing at 0, "99+" above 99. */
export function badgeLabel(count: number) {
  if (count <= 0) return null;
  return count > 99 ? '99+' : String(count);
}

/**
 * Header bell with unread badge + slide-down panel. Always visible; signed-out
 * visitors get a plain bell that sends them to log in (no list call, no socket).
 */
export function NotificationBell() {
  const { session } = useSession();
  // Keyed by user so the live socket and panel state reset on sign-out / account switch.
  return session ? <SignedInBell key={session.userId} /> : <SignedOutBell />;
}

function SignedOutBell() {
  const t = useT();
  const router = useRouter();
  const pathname = usePathname();
  return (
    <button
      type="button"
      onClick={() => router.push(`${ROUTES.login}?returnUrl=${encodeURIComponent(pathname)}`)}
      aria-label={t('Notifications')}
      className={headerActionClassName}
    >
      <Image src="/images/icons/notification.png" alt="" width={27} height={29} className="h-[29px] w-[27px]" />
    </button>
  );
}

function SignedInBell() {
  const t = useT();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  /** Ids that were unread when the panel opened: still highlighted after mark-all-read so the user can see what was new. */
  const [newIds, setNewIds] = useState<ReadonlySet<number>>(() => new Set());
  const { data, isPending, isError, refetch } = useLiveNotifications();
  const markAllRead = useMarkAllNotificationsRead();
  const markRead = useMarkNotificationRead();
  const remove = useDeleteNotification();
  const unread = data?.unreadCount ?? 0;
  const badge = badgeLabel(unread);

  const openPanel = () => {
    setNewIds(new Set((data?.items ?? []).filter((item) => !item.is_read).map((item) => item.id)));
    setOpen(true);
    void markAllRead();
  };

  const close = () => {
    setOpen(false);
    setNewIds(new Set());
  };

  const select = (item: AppNotification) => {
    void markRead(item.id);
    const link = item.link?.trim();
    if (!link) return;
    if (isInternalPath(link)) {
      close();
      router.push(link);
    } else if (isWebUrl(link)) {
      close();
      window.location.assign(link);
    }
  };

  return (
    <>
      <PushNotifier />
      <button
        type="button"
        onClick={() => (open ? close() : openPanel())}
        aria-label={badge ? `${t('Notifications')} (${t('Unread notifications')}: ${badge})` : t('Notifications')}
        aria-expanded={open}
        className={headerActionClassName}
      >
        <Image src="/images/icons/notification.png" alt="" width={27} height={29} className="h-[29px] w-[27px]" />
        {badge && (
          <span
            aria-hidden
            data-testid="notification-badge"
            className="absolute top-0.5 -right-2 h-[18px] min-w-[18px] rounded-full bg-red-600 px-1 text-center text-[11px] leading-[18px] font-bold text-white ring-2 ring-[#153450]"
          >
            {badge}
          </span>
        )}
      </button>

      <DialogShell
        open={open}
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
        <div className="flex-1 overflow-y-auto pb-2">
          {open && (
            <NotificationList
              items={data?.items}
              loading={isPending}
              failed={isError && !data}
              onRetry={() => void refetch()}
              isNew={(item) => !item.is_read || newIds.has(item.id)}
              onSelect={select}
              onDelete={(item) => void remove(item.id)}
            />
          )}
        </div>
      </DialogShell>
    </>
  );
}

interface NotificationListProps {
  items: AppNotification[] | undefined;
  loading: boolean;
  failed: boolean;
  onRetry: () => void;
  isNew: (item: AppNotification) => boolean;
  onSelect: (item: AppNotification) => void;
  onDelete: (item: AppNotification) => void;
}

function NotificationList({ items, loading, failed, onRetry, isNew, onSelect, onDelete }: NotificationListProps) {
  const t = useT();

  if (!items?.length) {
    if (loading) {
      return (
        <div className="flex justify-center py-10" role="status">
          <Spinner className="size-6 text-brand-orange" />
          <span className="sr-only">{t('Loading...')}</span>
        </div>
      );
    }
    if (failed) {
      return (
        <div className="px-8 py-10 text-center" role="alert">
          <p className="font-semibold">{t('Could not load notifications.')}</p>
          <button type="button" onClick={onRetry} className="mt-3 cursor-pointer rounded-full border border-neutral-300 px-4 py-1.5 text-sm font-semibold hover:bg-neutral-100">
            {t('Try again')}
          </button>
        </div>
      );
    }
    return (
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
        {group.items.map((item) => (
          <li key={item.id}>
            <NotificationRow item={item} unread={isNew(item)} onSelect={() => onSelect(item)} onDelete={() => onDelete(item)} />
          </li>
        ))}
      </ul>
    </section>
  ));
}

function NotificationRow({ item, unread, onSelect, onDelete }: { item: AppNotification; unread: boolean; onSelect: () => void; onDelete: () => void }) {
  const { t, language } = useI18n();

  return (
    <div className={cn('group flex items-center gap-1 pr-2', unread ? 'bg-blue-50/70' : 'hover:bg-neutral-50')}>
      <button type="button" onClick={onSelect} className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 py-2.5 pl-5 text-left">
        <Avatar src={item.image} name={item.store_name} className="size-11" />
        <span className="min-w-0 flex-1 text-sm leading-snug">
          {item.store_name && <span className="block truncate text-xs font-semibold text-neutral-600">{item.store_name}</span>}
          <span className={cn('block break-words', unread && 'font-semibold')}>{item.message}</span>
          <span className="block text-xs text-neutral-500">
            <time dateTime={item.created_at}>{relativeTime(item.created_at, t, language)}</time>
          </span>
        </span>
        {unread && (
          <span className="size-2 shrink-0 rounded-full bg-brand-blue">
            <span className="sr-only">{t('unread')}</span>
          </span>
        )}
      </button>
      <button
        type="button"
        onClick={onDelete}
        aria-label={t('Delete notification')}
        className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-full text-neutral-500 hover:bg-black/10 hover:text-ink focus-visible:outline-2 focus-visible:outline-brand-focus"
      >
        <X className="size-4" aria-hidden />
      </button>
    </div>
  );
}
