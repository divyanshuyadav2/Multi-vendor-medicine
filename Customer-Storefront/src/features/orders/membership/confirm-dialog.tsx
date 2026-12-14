'use client';

import { useEffect, useState } from 'react';
import { AlertCircle, AlertTriangle, SkipForward } from 'lucide-react';
import { ItemImage } from '@/features/shopping-lists/components/item-image';
import { useI18n } from '@/i18n/i18n-provider';
import { errorMessage } from '@/lib/api/types';
import { cn } from '@/lib/cn';
import { notify } from '@/lib/notify';
import { productImage } from '../utils';
import { membershipApi } from './api';
import { useRefreshOrders } from './hooks';
import { MemModal } from './modal';
import type { MembershipOrder } from './types';
import { paidPrice, planOf } from './utils';

export interface ConfirmAction {
  type: 'skip' | 'cancel';
  order: MembershipOrder;
}

/** "Skip next delivery?" / "Cancel subscription permanently?" (Angular: confirm modal). */
export function ConfirmDialog({ action, onChange }: { action: ConfirmAction | null; onChange: (action: ConfirmAction | null) => void }) {
  const { t } = useI18n();
  const refresh = useRefreshOrders();
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState<string | null>(null);

  // The success message closes itself (Angular: 2.2 s).
  useEffect(() => {
    if (!done) return;
    const id = window.setTimeout(() => {
      setDone(null);
      onChange(null);
    }, 2200);
    return () => window.clearTimeout(id);
  }, [done, onChange]);

  const close = () => {
    if (loading) return;
    setDone(null);
    onChange(null);
  };

  const submit = async () => {
    if (!action || loading) return;
    const skip = action.type === 'skip';
    setLoading(true);
    try {
      const response = await (skip ? membershipApi.skipNext(action.order.id) : membershipApi.cancel(action.order.id));
      setDone(response.message || t(skip ? 'Your next delivery has been skipped.' : 'Your subscription has been cancelled permanently.'));
      void refresh();
    } catch (error) {
      void notify.toast(
        errorMessage(error) || t(skip ? 'Unable to skip the next delivery. Please try again.' : 'Unable to cancel the subscription. Please try again.'),
        'error',
      );
    } finally {
      setLoading(false);
    }
  };

  const danger = action?.type === 'cancel';
  const plan = action ? planOf(action.order) : null;

  return (
    <MemModal
      open={action !== null}
      onClose={close}
      label={danger ? t('Cancel subscription permanently?') : t('Skip next delivery?')}
      closable={false}
      className="max-w-[min(440px,calc(100vw-32px))] px-[26px] pt-7 pb-[22px] text-center"
    >
      {action && done ? (
        <div className="animate-[mem-fade-up_.3s_ease_both] pt-2.5 pb-1.5" role="status">
          <svg
            viewBox="0 0 52 52"
            className="mx-auto block size-[72px] fill-none stroke-[3]"
            style={{ strokeLinecap: 'round', strokeLinejoin: 'round' }}
            aria-hidden
          >
            <circle
              cx="26"
              cy="26"
              r="24"
              className={cn(
                'animate-[cs-draw_.6s_ease-out_forwards] [stroke-dasharray:151] [stroke-dashoffset:151]',
                danger ? 'stroke-[#356186]' : 'stroke-[#16a34a]',
              )}
            />
            <path
              d="M15 27l7.5 7.5L37.5 19"
              className={cn(
                'animate-[cs-draw_.35s_.5s_ease-out_forwards] [stroke-dasharray:36] [stroke-dashoffset:36]',
                danger ? 'stroke-[#356186]' : 'stroke-[#16a34a]',
              )}
            />
          </svg>
          <h3 className="mt-3.5 mb-1 text-lg font-bold text-[#0f1111]">{danger ? t('Subscription cancelled') : t('Next delivery skipped')}</h3>
          <p className="text-[13px] leading-normal text-[#565959]">{done}</p>
        </div>
      ) : action ? (
        <>
          <span
            className={cn(
              'mx-auto mb-3.5 grid size-14 place-items-center rounded-full',
              danger ? 'bg-[#fdecec] text-[#dc2626]' : 'bg-[#f3f7fa] text-[#356186]',
            )}
          >
            {danger ? <AlertTriangle className="size-[26px]" aria-hidden /> : <SkipForward className="size-[26px]" aria-hidden />}
          </span>
          <h3 className="mb-1 text-lg font-bold text-[#0f1111]">{danger ? t('Cancel subscription permanently?') : t('Skip next delivery?')}</h3>

          {danger ? (
            <>
              <div className="mt-3 mb-4 flex items-center gap-3 rounded-[10px] border border-[#e6e8eb] bg-[#f8f9fb] px-3 py-2.5 text-left">
                <ItemImage src={productImage(action.order)} alt="" className="size-12 rounded-lg border-[#e6e8eb] p-1" />
                <div className="min-w-0">
                  <p className="truncate text-[13.5px] font-bold text-[#0f1111]">{action.order.product?.product_name || '—'}</p>
                  <p className="mt-[3px] flex gap-2 text-[11.5px] text-[#565959]">
                    {plan?.recurrence_title && (
                      <span className="font-semibold text-[#356186] after:ml-2 after:text-[#c5d4e0] after:content-['•']">{plan.recurrence_title}</span>
                    )}
                    <span>${paidPrice(action.order)}</span>
                  </p>
                </div>
              </div>
              <div className="mb-3.5 text-left">
                <p className="mb-2 text-xs font-bold tracking-[0.4px] text-[#0f1111] uppercase">{t('What happens when you cancel')}</p>
                {['All upcoming deliveries will be stopped', 'Your card will not be charged again', 'Your recurring discount will be lost'].map((line) => (
                  <p key={line} className="flex items-center gap-2.5 py-[5px] text-[13px] text-[#3f4447]">
                    <span className="relative size-[18px] shrink-0 rounded-full bg-[#fdecec] before:absolute before:top-1/2 before:left-1/2 before:h-[1.6px] before:w-2 before:-translate-1/2 before:rotate-45 before:rounded-[1px] before:bg-[#dc2626] after:absolute after:top-1/2 after:left-1/2 after:h-[1.6px] after:w-2 after:-translate-1/2 after:-rotate-45 after:rounded-[1px] after:bg-[#dc2626]" />
                    {t(line)}
                  </p>
                ))}
              </div>
              <p className="mb-3 flex items-start gap-2 rounded-lg border border-l-[3px] border-[#fecaca] border-l-[#dc2626] bg-[#fef2f2] px-3 py-2.5 text-left text-xs leading-[1.45] font-medium text-[#9b1c1c]">
                <AlertCircle className="mt-px size-4 shrink-0 text-[#dc2626]" aria-hidden />
                {t('This is permanent and cannot be undone. To subscribe again you will need to place a new order.')}
              </p>
              <button
                type="button"
                disabled={loading}
                onClick={() => onChange({ ...action, type: 'skip' })}
                className="mb-4 w-full cursor-pointer rounded-lg border border-dashed border-[#c5d4e0] bg-[#f3f7fa] px-3 py-2.5 text-[12.5px] text-[#565959] transition-colors hover:enabled:border-[#356186] hover:enabled:bg-[#e6eef5]"
              >
                {t('Just need a break?')} <strong className="ml-1 text-[#356186]">{t('Skip next delivery instead')}</strong>
              </button>
              <div className="mt-1.5 flex flex-col gap-2">
                <button
                  type="button"
                  disabled={loading}
                  onClick={close}
                  className="w-full cursor-pointer rounded-[10px] bg-[#356186] py-3 text-[13.5px] font-bold text-white hover:enabled:bg-[#2b4f6e] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {t('Keep My Subscription')}
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={submit}
                  className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-[10px] border-[1.5px] border-[#dc2626] bg-white py-3 text-[13.5px] font-bold text-[#dc2626] hover:enabled:bg-[#dc2626] hover:enabled:text-white disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading && <span className="size-3.5 animate-spin rounded-full border-2 border-current border-r-transparent" aria-hidden />}
                  {loading ? t('Cancelling…') : t('Cancel Permanently')}
                </button>
              </div>
            </>
          ) : (
            <>
              <p className="mb-3 text-[13px] font-semibold text-[#356186]">{action.order.product?.product_name || '—'}</p>
              <p className="mb-3.5 text-[13px] leading-normal text-[#565959]">
                {t(
                  'Your upcoming delivery will be skipped and you will not be charged for it. Your subscription stays active and resumes with the following cycle.',
                )}
              </p>
              <div className="mt-1.5 flex gap-2.5">
                <button
                  type="button"
                  disabled={loading}
                  onClick={close}
                  className="flex-1 cursor-pointer rounded-[10px] border-[1.5px] border-[#e6e8eb] bg-white py-3 text-[13px] font-semibold text-[#555] hover:bg-[#f5f7f9]"
                >
                  {t('Not now')}
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={submit}
                  className="flex-[2] cursor-pointer rounded-[10px] bg-brand-orange py-3 text-[13px] font-bold text-white transition-colors hover:enabled:bg-[#d96c00] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading ? t('Please wait…') : t('Yes, Skip Next')}
                </button>
              </div>
            </>
          )}
        </>
      ) : null}
    </MemModal>
  );
}
