'use client';

import { useState } from 'react';
import Link from 'next/link';
import { CalendarCheck, Check, Plus, Store } from 'lucide-react';
import { Spinner } from '@/components/ui/spinner';
import { ROUTES } from '@/config/routes';
import { useI18n } from '@/i18n/i18n-provider';
import { errorMessage } from '@/lib/api/types';
import { cn } from '@/lib/cn';
import { notify } from '@/lib/notify';
import { useHydrated } from '@/lib/use-hydrated';
import { followedStoreId, followedStoreLogo, followedStoreName, type FollowedStore } from '../api';
import { useFollowedStores, useToggleFollow } from '../hooks';

const panel = 'overflow-hidden rounded-[5px] border border-[#e2e2e2] bg-white';
const row = 'flex items-center gap-3.5 border-b border-line-soft px-4 py-3.5 last:border-b-0 sm:px-5';

function followedSince(value: string | null | undefined, language: string) {
  if (!value) return null;
  const date = new Date(value.replace(' ', 'T'));
  return Number.isNaN(date.getTime()) ? null : date.toLocaleDateString(language === 'es' ? 'es-PA' : 'en-US', { dateStyle: 'medium' });
}

function StoreAvatar({ store }: { store: FollowedStore }) {
  const [failed, setFailed] = useState(false);
  const logo = failed ? null : followedStoreLogo(store);
  return (
    <span
      aria-hidden
      className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-full bg-brand-navy text-lg font-bold text-white ring-2 ring-[#fde3c8]"
    >
      {logo ? (
        // eslint-disable-next-line @next/next/no-img-element -- store logos come from the API bucket
        <img src={logo} alt="" className="size-full bg-white object-cover" onError={() => setFailed(true)} />
      ) : (
        followedStoreName(store).charAt(0).toUpperCase() || <Store className="size-5" />
      )}
    </span>
  );
}

function StoreRow({ store, following, busy, onToggle }: { store: FollowedStore; following: boolean; busy: boolean; onToggle: () => void }) {
  const { t, language } = useI18n();
  const name = followedStoreName(store);
  const since = followedSince(store.followed_at, language);
  return (
    <li className={cn(row, 'transition-colors hover:bg-[#fafafa]')}>
      <StoreAvatar store={store} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[15px] font-semibold text-ink">{name}</p>
        <p className="mt-0.5 flex items-start gap-1.5 text-[13px] leading-[18px] text-body">
          {following ? (
            since && (
              <>
                <CalendarCheck className="mt-0.5 size-3.5 shrink-0 text-brand-orange" aria-hidden />
                <span>
                  {t('Following since')} {since}
                </span>
              </>
            )
          ) : (
            <span>{t('You unfollowed this store')}</span>
          )}
        </p>
      </div>
      <button
        type="button"
        disabled={busy}
        onClick={onToggle}
        aria-pressed={following}
        aria-label={`${following ? t('Unfollow') : t('Follow')} ${name}`}
        className={cn(
          'group inline-flex min-w-[104px] shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full border px-3 py-1.5 sm:min-w-[118px] sm:px-4 text-[13px] font-semibold transition-colors disabled:cursor-default disabled:opacity-70',
          following
            ? 'border-brand-orange bg-white text-brand-orange hover:border-danger hover:bg-[#fff1f1] hover:text-danger'
            : 'border-brand-orange bg-brand-orange text-white hover:border-brand-orange-dark hover:bg-brand-orange-dark',
        )}
      >
        {busy ? (
          <Spinner className="size-3.5" />
        ) : following ? (
          <>
            <Check className="size-3.5 group-hover:hidden" strokeWidth={3} aria-hidden />
            <span className="group-hover:hidden">{t('Following')}</span>
            <span className="hidden group-hover:inline">{t('Unfollow')}</span>
          </>
        ) : (
          <>
            <Plus className="size-3.5" strokeWidth={3} aria-hidden />
            {t('Follow')}
          </>
        )}
      </button>
    </li>
  );
}

function Skeleton() {
  return (
    <div aria-busy className={panel}>
      <div className="h-[62px] border-b border-line-soft bg-[#fafafa]" />
      {[0, 1, 2].map((i) => (
        <div key={i} className={row}>
          <span className="size-12 animate-pulse rounded-full bg-neutral-100" />
          <span className="flex-1 space-y-2">
            <span className="block h-4 w-40 animate-pulse rounded bg-neutral-100" />
            <span className="block h-3 w-28 animate-pulse rounded bg-neutral-100" />
          </span>
          <span className="h-8 w-[118px] animate-pulse rounded-full bg-neutral-100" />
        </div>
      ))}
    </div>
  );
}

function EmptyState() {
  const { t } = useI18n();
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      <span className="mb-4 grid size-16 place-items-center rounded-full bg-[#fff3e6] text-brand-orange" aria-hidden>
        <Store className="size-8" strokeWidth={1.75} />
      </span>
      <p className="mb-1 text-base font-semibold text-ink">{t("You're not following any stores yet")}</p>
      <p className="max-w-sm text-sm text-body">{t('Follow a store from its product page to get notified about new products and offers.')}</p>
      <Link
        href={ROUTES.home}
        className="mt-5 rounded-full bg-brand-orange px-6 py-2 text-sm font-semibold text-white hover:bg-brand-orange-dark hover:text-white hover:no-underline"
      >
        {t('Start shopping')}
      </Link>
    </div>
  );
}

/**
 * /myaccount/followed-stores (Angular: FollowedStoresComponent). Unfollowing
 * keeps the row so the user can follow again, as in Angular.
 */
export function FollowedStoresView() {
  const { t } = useI18n();
  const query = useFollowedStores();
  const toggle = useToggleFollow();
  /** Stores whose follow state changed on this page (id -> following). */
  const [overrides, setOverrides] = useState<Record<number, boolean>>({});
  const [busyIds, setBusyIds] = useState<Set<number>>(new Set());
  const stores = query.data?.pages.flatMap((page) => page.stores) ?? [];
  const total = query.data?.pages[0]?.total ?? stores.length;

  const onToggle = (store: FollowedStore) => {
    const id = followedStoreId(store);
    if (!id || busyIds.has(id)) return;
    const wasFollowing = overrides[id] ?? true;
    setOverrides((prev) => ({ ...prev, [id]: !wasFollowing }));
    setBusyIds((prev) => new Set(prev).add(id));
    toggle.mutate(
      { storeId: id, follow: !wasFollowing },
      {
        onError: (error) => {
          setOverrides((prev) => ({ ...prev, [id]: wasFollowing }));
          void notify.toast(errorMessage(error), 'error');
        },
        onSettled: () =>
          setBusyIds((prev) => {
            const next = new Set(prev);
            next.delete(id);
            return next;
          }),
      },
    );
  };

  const hydrated = useHydrated();
  if (!hydrated || query.isPending) return <Skeleton />;
  if (!stores.length) {
    return (
      <div className={panel}>
        <EmptyState />
      </div>
    );
  }

  return (
    <section className={panel} aria-labelledby="followed-stores-title">
      <header className="flex items-center justify-between gap-3 border-b border-line-soft bg-[#fafafa] px-4 py-3.5 sm:px-5">
        <div className="min-w-0">
          <h2 id="followed-stores-title" className="text-base font-semibold text-ink">
            {t('Stores you follow')}
          </h2>
          <p className="text-[13px] text-body">{t('Get notified about their new products and offers.')}</p>
        </div>
        <span className="shrink-0 rounded-full bg-[#fff3e6] px-3 py-1 text-[13px] font-semibold text-brand-orange">
          {total} {t(total === 1 ? 'store' : 'stores')}
        </span>
      </header>
      <ul>
        {stores.map((store) => {
          const id = followedStoreId(store);
          return <StoreRow key={id} store={store} following={overrides[id] ?? true} busy={busyIds.has(id)} onToggle={() => onToggle(store)} />;
        })}
      </ul>
      {query.hasNextPage && (
        <div className="border-t border-line-soft p-3.5 text-center">
          <button
            type="button"
            disabled={query.isFetchingNextPage}
            onClick={() => void query.fetchNextPage()}
            className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-brand-orange px-6 py-1.5 text-[13px] font-semibold text-brand-orange transition-colors hover:bg-[#fff3e6] disabled:cursor-default disabled:opacity-60"
          >
            {query.isFetchingNextPage && <Spinner className="size-3.5" />}
            {query.isFetchingNextPage ? t('Loading...') : t('Load more')}
          </button>
        </div>
      )}
    </section>
  );
}
