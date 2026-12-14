'use client';

import { useState } from 'react';
import { Repeat, Tag, Truck, XCircle } from 'lucide-react';
import { ItemImage } from '@/features/shopping-lists/components/item-image';
import { useI18n } from '@/i18n/i18n-provider';
import { cn } from '@/lib/cn';
import { useHydrated } from '@/lib/use-hydrated';
import { DotLoader, Paginator, useListParams } from '../components/list-controls';
import { productImage, titleCase } from '../utils';
import { ConfirmDialog, type ConfirmAction } from './confirm-dialog';
import { DetailDialog } from './detail-dialog';
import { EditDialog } from './edit-dialog';
import { useMembershipOrders } from './hooks';
import type { MembershipOrder } from './types';
import { buildStats, cycleInfo, deliveryModeOf, isCancelled, money, paidPrice, planOf, statusLabel, whenLabel } from './utils';

const BADGE: Record<string, string> = {
  ordered: 'bg-[#e8f1fb] text-[#1d4ed8]',
  active: 'bg-[#e8f8ef] text-[#15803d]',
  cancelled: 'bg-[#fdecec] text-[#b91c1c]',
  closed: 'bg-[#f3f4f6] text-[#6b7280]',
};

const shortDate = (date: Date, language: string, withYear = false) =>
  date.toLocaleDateString(language === 'es' ? 'es-PA' : 'en-US', { weekday: 'short', month: 'short', day: 'numeric', ...(withYear && { year: 'numeric' }) });

/** /order/membership-orders: the shopper's subscriptions (Angular: MembershipOrdersComponent). */
export function MembershipView() {
  const { t, language } = useI18n();
  const hydrated = useHydrated();
  const { page, pageSize, setPage, setPageSize } = useListParams();
  const query = useMembershipOrders(page, pageSize);
  const [detail, setDetail] = useState<MembershipOrder | null>(null);
  const [editing, setEditing] = useState<MembershipOrder | null>(null);
  const [confirm, setConfirm] = useState<ConfirmAction | null>(null);

  if (!hydrated || query.isPending || query.isPlaceholderData) return <DotLoader />;
  const orders = query.data?.items ?? [];
  const total = query.data?.total ?? 0;
  const stats = buildStats(orders);
  // The open detail pop-up follows the list (e.g. after a cancel).
  const detailOrder = detail ? (orders.find((order) => order.id === detail.id) ?? detail) : null;

  return (
    <div className="relative min-h-[400px]">
      <div className="mb-3 flex items-center justify-between">
        <span className="text-base font-bold text-[#0f1111]">
          {t('Recurring Orders')}
          <span className="ml-2 rounded-full bg-[#356186] px-2.5 py-0.5 text-xs text-white">{total}</span>
        </span>
      </div>

      {query.isError ? (
        <p className="my-8 text-center text-sm text-[#888]">{t('Unable to load recurring orders')}</p>
      ) : orders.length === 0 ? (
        <p className="my-8 text-center text-sm text-[#888]">{t('You have no recurring orders.')}</p>
      ) : (
        <>
          <div className="mb-[22px] grid grid-cols-1 gap-3.5 min-[561px]:grid-cols-2 min-[901px]:grid-cols-[1.3fr_1fr_1fr]">
            <div className="relative flex min-w-0 animate-[mem-fade-up_.45s_ease_both] items-start gap-3 overflow-hidden rounded-xl bg-linear-135 from-brand-navy to-[#356186] px-[18px] py-4 text-white after:absolute after:-top-10 after:-right-10 after:size-[140px] after:rounded-full after:bg-[radial-gradient(circle,rgba(240,121,6,.45),transparent_70%)]">
              <span className="grid size-10 shrink-0 place-items-center rounded-[10px] bg-white/15 text-[#ffb35c]">
                <Tag className="size-[22px]" aria-hidden />
              </span>
              <div className="relative min-w-0">
                <p className="text-[11.5px] font-semibold tracking-[0.4px] text-white/75 uppercase">{t('Estimated savings / month')}</p>
                <p className="my-0.5 text-[26px] leading-[1.2] font-extrabold">${money(stats.monthlySavings)}</p>
                <p className="text-xs text-white/80">
                  ${money(stats.savingsPerCycle)} {t('saved on every delivery cycle')}
                </p>
              </div>
            </div>
            <Stat
              icon={<Repeat className="size-5" aria-hidden />}
              label={t('Active subscriptions')}
              value={String(stats.active)}
              sub={t('Auto-delivered, no reordering needed')}
              delay=".08s"
            />
            {stats.next && (
              <Stat
                icon={<Truck className="size-5" aria-hidden />}
                label={t('Next delivery')}
                value={whenLabel(stats.next.days, t)}
                sub={`${shortDate(stats.next.date, language)} · ${stats.next.name}`}
                delay=".16s"
                ellipsis
              />
            )}
          </div>

          <div className="mb-6 grid grid-cols-1 gap-5 min-[561px]:grid-cols-2 min-[901px]:grid-cols-3">
            {orders.map((order, index) => (
              <SubscriptionCard
                key={order.id}
                order={order}
                index={index}
                onDetail={() => setDetail(order)}
                onEdit={() => setEditing(order)}
                onConfirm={(type) => setConfirm({ type, order })}
              />
            ))}
          </div>
        </>
      )}

      <Paginator total={total} page={page} pageSize={pageSize} onPage={setPage} onPageSize={setPageSize} />

      <DetailDialog order={detailOrder} onClose={() => setDetail(null)} onConfirm={(type, order) => setConfirm({ type, order })} />
      <ConfirmDialog action={confirm} onChange={setConfirm} />
      <EditDialog order={editing} onClose={() => setEditing(null)} />
    </div>
  );
}

function Stat({
  icon,
  label,
  value,
  sub,
  delay,
  ellipsis,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub: string;
  delay: string;
  ellipsis?: boolean;
}) {
  return (
    <div
      className="flex min-w-0 animate-[mem-fade-up_.45s_ease_both] items-start gap-3 rounded-xl border border-[#e6e8eb] bg-white px-[18px] py-4"
      style={{ animationDelay: delay }}
    >
      <span className="grid size-10 shrink-0 place-items-center rounded-[10px] bg-[#f3f7fa] text-[#356186]">{icon}</span>
      <div className="min-w-0">
        <p className="text-[11.5px] font-semibold tracking-[0.4px] text-[#6b7280] uppercase">{label}</p>
        <p className="my-0.5 text-[22px] leading-[1.2] font-extrabold text-[#0f1111]">{value}</p>
        <p className={cn('text-xs text-[#6b7280]', ellipsis && 'truncate')}>{sub}</p>
      </div>
    </div>
  );
}

function SubscriptionCard({
  order,
  index,
  onDetail,
  onEdit,
  onConfirm,
}: {
  order: MembershipOrder;
  index: number;
  onDetail: () => void;
  onEdit: () => void;
  onConfirm: (type: 'skip' | 'cancel') => void;
}) {
  const { t, language } = useI18n();
  const cancelled = isCancelled(order);
  const info = cycleInfo(order);
  const plan = planOf(order);
  const status = statusLabel(order);
  const mode = deliveryModeOf(order);

  return (
    <div
      className={cn(
        'flex animate-[mem-fade-up_.45s_ease_backwards] flex-col overflow-hidden rounded-[10px] border border-[#e6e8eb] bg-white shadow-[0_1px_2px_rgba(15,17,17,0.04)] transition-[box-shadow,translate]',
        cancelled ? '[&_img]:opacity-60 [&_img]:grayscale' : 'hover:-translate-y-0.5 hover:shadow-[0_8px_24px_rgba(53,97,134,0.14)]',
      )}
      style={{ animationDelay: `${index * 70}ms` }}
    >
      <button
        type="button"
        onClick={onDetail}
        aria-label={`${t('View Details')}: ${order.product?.product_name ?? ''}`}
        className="group/img relative h-[190px] cursor-pointer overflow-hidden bg-[#f8f9fb]"
      >
        <ItemImage
          src={productImage(order)}
          alt=""
          className="size-full rounded-none border-0 bg-transparent p-3 transition-transform duration-300 group-hover/img:scale-105"
        />
        {status && (
          <span className={cn('absolute top-2.5 left-2.5 rounded-full px-2.5 py-[3px] text-[11px] font-bold', BADGE[status] ?? BADGE.closed)}>
            {t(titleCase(status))}
          </span>
        )}
        {info.saving > 0 && !cancelled && (
          <span className="absolute top-2.5 right-2.5 rounded-full bg-brand-orange px-2.5 py-1 text-[11px] font-bold text-white shadow-[0_2px_6px_rgba(240,121,6,.35)]">
            {t('Save')} ${money(info.saving)}
          </span>
        )}
        <span className="absolute inset-0 grid place-items-center bg-[#356186]/55 text-sm font-bold text-white opacity-0 transition-opacity group-hover/img:opacity-100 group-focus-visible/img:opacity-100">
          {t('View Details')}
        </span>
      </button>

      <div className="flex-1 px-4 pt-3.5 pb-2">
        <p className="mb-[3px] truncate text-sm font-bold text-[#0f1111]">{order.product?.product_name || '—'}</p>
        <p className="mb-2.5 text-xs text-[#356186]">{titleCase(order.product?.store_name)}</p>
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="text-[15px] font-bold text-[#1e1e2f]">${paidPrice(order)}</span>
          <span className="rounded-full bg-[#356186] px-2 py-px text-xs font-semibold text-white">× {order.quantity || 1}</span>
          {plan.recurrence_title && (
            <span className="rounded-full bg-[#f3f7fa] px-2 py-0.5 text-[11px] font-semibold text-[#356186]">{plan.recurrence_title}</span>
          )}
        </div>
        {info.next && info.daysLeft !== null && info.daysLeft >= 0 && !cancelled && (
          <div className="mt-2.5 rounded-lg border border-[#eef0f2] bg-[#f8f9fb] px-2.5 py-2">
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-[11px] font-semibold text-[#6b7280]">{t('Next delivery')}</span>
              <span className={cn('text-xs font-bold', info.daysLeft <= 2 ? 'text-brand-orange' : 'text-[#356186]')}>{whenLabel(info.daysLeft, t)}</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-[3px] bg-[#e6e8eb]">
              <span
                className="block h-full origin-left animate-[mcd-grow_.9s_ease-out_both] rounded-[3px] bg-linear-to-r from-[#356186] to-brand-orange"
                style={{ width: `${info.progress}%` }}
              />
            </div>
            <p className="mt-[5px] text-[11px] text-[#6b7280]">{shortDate(info.next, language, true)}</p>
          </div>
        )}
        <span className="mt-2 inline-flex rounded-full border border-[#d5e0ea] bg-[#f3f7fa] px-2.5 py-[3px] text-[11.5px] font-bold text-[#356186]">
          {mode === 'self_pickup' ? t('Self Pickup') : mode === 'Express Delivery' ? t('Express Delivery') : t('Regular Delivery')}
        </span>
      </div>

      {cancelled ? (
        <p className="mx-4 mb-3.5 rounded-lg bg-[#fdecec] px-3 py-2 text-center text-xs font-semibold text-[#b91c1c]">
          {t('This subscription has been cancelled.')}
        </p>
      ) : (
        <div className="flex flex-col gap-2 border-t border-[#eef0f2] px-4 py-3">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => onConfirm('skip')}
              className="flex-1 cursor-pointer rounded-lg border-[1.5px] border-[#e6e8eb] bg-white py-2 text-xs font-semibold text-[#555] transition-colors hover:bg-[#f5f7f9] hover:text-[#1e1e2f]"
            >
              {t('Skip Next')}
            </button>
            <button
              type="button"
              onClick={onEdit}
              className="flex-1 cursor-pointer rounded-lg bg-brand-orange py-2 text-xs font-semibold text-white transition-colors hover:bg-[#d96c00]"
            >
              {t('Edit Subscription')}
            </button>
          </div>
          <button
            type="button"
            onClick={() => onConfirm('cancel')}
            className="inline-flex h-[34px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[#f1d3d3] bg-[#fffafa] text-xs font-semibold text-[#c53030] transition-colors hover:border-[#dc2626] hover:bg-[#dc2626] hover:text-white"
          >
            <XCircle className="size-3.5" aria-hidden />
            {t('Cancel Subscription')}
          </button>
        </div>
      )}
    </div>
  );
}
