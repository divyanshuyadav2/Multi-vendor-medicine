'use client';

import type { ReactNode } from 'react';
import Image from 'next/image';
import { DollarSign, Repeat, Truck, XCircle } from 'lucide-react';
import { ItemImage } from '@/features/shopping-lists/components/item-image';
import { useI18n } from '@/i18n/i18n-provider';
import { cn } from '@/lib/cn';
import { mediumDate, productImage, stateName, titleCase } from '../utils';
import { MemModal, SectionTitle } from './modal';
import type { MembershipOrder } from './types';
import { deliveryModeOf, formatDiscount, isCancelled, money, num, orderSummary, paidPrice, pickupOf, planOf, statusLabel } from './utils';

const STATUS: Record<string, string> = {
  ordered: 'bg-[#dbeafe] text-[#1d4ed8]',
  active: 'bg-[#dcfce7] text-[#16a34a]',
  cancelled: 'bg-[#fee2e2] text-[#dc2626]',
  closed: 'bg-[#f3f4f6] text-[#6b7280]',
};

export function StatusPill({ order }: { order: MembershipOrder }) {
  const { t } = useI18n();
  const status = statusLabel(order);
  if (!status) return null;
  return <span className={cn('inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold', STATUS[status] ?? STATUS.closed)}>{t(titleCase(status))}</span>;
}

/** Product, price breakdown, plan and delivery of a subscription (Angular: detail modal). */
export function DetailDialog({
  order,
  onClose,
  onConfirm,
}: {
  order: MembershipOrder | null;
  onClose: () => void;
  onConfirm: (type: 'skip' | 'cancel', order: MembershipOrder) => void;
}) {
  const { t } = useI18n();
  return (
    <MemModal open={order !== null} onClose={onClose} label={t('View Details')} className="max-w-[min(520px,calc(100vw-32px))] px-6 pt-6 pb-5">
      {order && <DetailBody order={order} onConfirm={onConfirm} />}
    </MemModal>
  );
}

function DetailBody({ order, onConfirm }: { order: MembershipOrder; onConfirm: (type: 'skip' | 'cancel', order: MembershipOrder) => void }) {
  const { t, language } = useI18n();
  const plan = planOf(order);
  const s = orderSummary(order);
  const pickup = pickupOf(order);
  const address = order.address ?? {};
  const isPickup = deliveryModeOf(order) === 'self_pickup';
  const row = 'flex items-center justify-between py-[5px] text-[13px]';
  const discountRow = (label: string, value: unknown) => (
    <div className={cn(row, '-mx-2 my-0.5 rounded-md bg-[#f0fff4] px-2 py-1')}>
      <span className="flex items-center gap-1.5 text-[#555]">
        <span className="size-2 shrink-0 rounded-full bg-[#16a34a]" aria-hidden />
        {label}
      </span>
      <span className="font-semibold text-[#16a34a]">− ${money(value)}</span>
    </div>
  );

  return (
    <>
      <div className="mb-[18px] flex items-start gap-4 border-b border-[#eef0f2] pb-[18px]">
        <ItemImage src={productImage(order)} alt={order.product?.product_name ?? ''} className="size-20 rounded-[10px] border-[#e6e8eb] bg-[#f5f7f9] p-1.5" />
        <div className="min-w-0 flex-1 pr-8">
          <p className="mb-[3px] text-[15px] leading-[1.3] font-bold text-[#0f1111]">{order.product?.product_name || '—'}</p>
          <p className="mb-2 text-xs text-[#356186]">{titleCase(order.product?.store_name)}</p>
          <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
            <StatusPill order={order} />
            <span className="rounded-full bg-[#356186] px-[9px] py-px text-[11.5px] font-bold text-white">× {order.quantity || 1}</span>
            {plan.recurrence_title && (
              <span className="rounded-full bg-[#f3f7fa] px-2 py-0.5 text-[11px] font-semibold text-[#356186]">{plan.recurrence_title}</span>
            )}
          </div>
          <p className="text-[11.5px] text-[#888]">
            {t('Order #')}
            {order.custom_order_id || '—'}
            {order.orderDate && ` · ${mediumDate(order.orderDate, language)}`}
          </p>
        </div>
      </div>

      <section className="mb-[18px]">
        <SectionTitle icon={<DollarSign className="size-[15px]" aria-hidden />}>{t('Price Breakdown')}</SectionTitle>
        <div className="rounded-[10px] border border-[#d5e0ea] bg-[#f7fafc] px-4 py-3">
          <div className={row}>
            <span className="text-[#555]">
              {t('Subtotal')}
              {s.itemsQty ? (
                <span className="ml-1.5 text-[11px] text-[#999]">
                  ({s.itemsQty} {t(Number(s.itemsQty) === 1 ? 'item' : 'items')})
                </span>
              ) : null}
            </span>
            <span className="font-semibold text-[#1e1e2f]">${s.subTotal !== null ? money(s.subTotal) : '0.00'}</span>
          </div>
          <div className={row}>
            <span className="text-[#555]">{t('Delivery')}</span>
            {s.delivery === 'free' || s.delivery === null || num(s.delivery) === 0 ? (
              <span className="font-semibold text-[#16a34a]">{t('Free')}</span>
            ) : (
              <span className="font-semibold text-[#1e1e2f]">${money(s.delivery)}</span>
            )}
          </div>
          {s.isRecurring && num(s.firstDisc) > 0 && discountRow(t('1st Order Discount'), s.firstDisc)}
          {s.isRecurring && num(s.nextDisc) > 0 && discountRow(t('Recurring Discount'), s.nextDisc)}
          {!s.isRecurring && num(s.discounts) > 0 && discountRow(t('Discount'), s.discounts)}
          {num(s.taxes) > 0 && (
            <div className={row}>
              <span className="text-[#555]">{t('Tax')}</span>
              <span className="font-semibold text-[#1e1e2f]">+ ${money(s.taxes)}</span>
            </div>
          )}
          {num(s.theians) > 0 && (
            <div className={cn(row, '-mx-2 my-0.5 rounded-md bg-[#f5f3ff] px-2 py-1')}>
              <span className="flex items-center gap-1.5 text-[#555]">
                <Image src="/images/orders/wings.png" alt="" width={16} height={16} className="size-4 object-contain" />
                {t('Theians Used')}
              </span>
              <span className="font-semibold text-[#7c3aed]">− ${money(s.theians)}</span>
            </div>
          )}
          <div className="my-2 border-t border-dashed border-[#c5d4e0]" />
          <div className={cn(row, 'pt-2')}>
            <span className="text-[13.5px] font-bold text-[#0f1111]">{t('Total Paid')}</span>
            <span className="text-[17px] font-extrabold text-[#356186]">${paidPrice(order)}</span>
          </div>
        </div>
      </section>

      {plan.recurrence_title && (
        <section className="mb-[18px]">
          <SectionTitle icon={<Repeat className="size-[15px]" aria-hidden />}>{t('Recurring Plan')}</SectionTitle>
          <div className="grid gap-2.5 min-[481px]:grid-cols-2">
            <Tile label={t('Frequency')}>
              {plan.recurrence_title}
              {plan.recurrence_days ? (
                <span className="ml-1 text-[11px] font-normal text-[#999]">
                  ({t('every')} {plan.recurrence_days} {t(plan.recurrence_days > 1 ? 'days' : 'day')})
                </span>
              ) : null}
            </Tile>
            {plan.start_date && <Tile label={t('Start Date')}>{mediumDate(plan.start_date, language)}</Tile>}
            {plan.first_order_value != null && (
              <Tile label={t('1st Order')} green>
                {formatDiscount(plan.first_order_value, plan.first_order_type)}
              </Tile>
            )}
            {plan.recurring_value != null && (
              <Tile label={t('Ongoing')} green>
                {formatDiscount(plan.recurring_value, plan.recurring_type)}
              </Tile>
            )}
          </div>
        </section>
      )}

      <section className="mb-0">
        <SectionTitle icon={<Truck className="size-[15px]" aria-hidden />}>{isPickup ? t('Self Pickup') : t('Delivery Address')}</SectionTitle>
        {isPickup ? (
          pickup.receiver ? (
            <InfoCard>
              <Row label={t('Receiver')}>{pickup.receiver}</Row>
              {pickup.receiver_email && <Row label={t('Email')}>{pickup.receiver_email}</Row>}
              {pickup.identification_no && <Row label={t('ID No')}>{pickup.identification_no}</Row>}
              {pickup.pickup_date && <Row label={t('Date')}>{mediumDate(pickup.pickup_date, language)}</Row>}
              {pickup.pickup_from && (
                <Row label={t('Time')}>
                  {pickup.pickup_from} – {pickup.pickup_to}
                </Row>
              )}
            </InfoCard>
          ) : (
            <p className="text-[13px] text-[#888]">{t('No pickup details available.')}</p>
          )
        ) : address.full_name ? (
          <InfoCard>
            <Row label={t('Name')}>{address.full_name}</Row>
            {address.address_1 && (
              <Row label={t('Address')}>
                {address.address_1}
                {address.address ? `, ${address.address}` : ''}
              </Row>
            )}
            <Row label={t('City')}>
              {address.city}, {stateName(address.state_name)} {address.zip_code}
            </Row>
            {address.country_name && <Row label={t('Country')}>{stateName(address.country_name)}</Row>}
            {address.mobile && <Row label={t('Phone')}>{address.mobile}</Row>}
          </InfoCard>
        ) : (
          <p className="text-[13px] text-[#888]">{t('No address details available.')}</p>
        )}
      </section>

      {isCancelled(order) ? (
        <p className="mt-[18px] rounded-lg bg-[#fdecec] px-3 py-2 text-center text-xs font-semibold text-[#b91c1c]">
          {t('This subscription has been cancelled.')}
        </p>
      ) : (
        <div className="mt-[18px] flex gap-2.5 border-t border-[#eef0f2] pt-4">
          <button
            type="button"
            onClick={() => onConfirm('skip', order)}
            className="flex-1 cursor-pointer rounded-lg border-[1.5px] border-[#e6e8eb] bg-white py-2.5 text-[13px] font-semibold text-[#555] hover:bg-[#f5f7f9] hover:text-[#1e1e2f]"
          >
            {t('Skip Next Delivery')}
          </button>
          <button
            type="button"
            onClick={() => onConfirm('cancel', order)}
            className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[#f1d3d3] bg-[#fffafa] py-2.5 text-[13px] font-semibold text-[#c53030] transition-colors hover:border-[#dc2626] hover:bg-[#dc2626] hover:text-white"
          >
            <XCircle className="size-[15px]" aria-hidden />
            {t('Cancel Subscription')}
          </button>
        </div>
      )}
    </>
  );
}

function Tile({ label, green, children }: { label: string; green?: boolean; children: ReactNode }) {
  return (
    <div className={cn('rounded-lg border px-3 py-2.5', green ? 'border-[#bbf7d0] bg-[#f0fff4]' : 'border-[#e6e8eb] bg-[#f5f7f9]')}>
      <p className="mb-[3px] text-[11px] font-semibold tracking-[0.03em] text-[#888] uppercase">{label}</p>
      <p className={cn('text-[13px] font-bold', green ? 'text-[#16a34a]' : 'text-[#1e1e2f]')}>{children}</p>
    </div>
  );
}

function InfoCard({ children }: { children: ReactNode }) {
  return <div className="flex flex-col gap-[5px] rounded-lg border border-[#e6e8eb] bg-[#f5f7f9] px-3.5 py-3">{children}</div>;
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex gap-2.5 text-[13px]">
      <span className="min-w-[70px] shrink-0 font-semibold text-[#555]">{label}</span>
      <span className="min-w-0 wrap-anywhere">{children}</span>
    </div>
  );
}
