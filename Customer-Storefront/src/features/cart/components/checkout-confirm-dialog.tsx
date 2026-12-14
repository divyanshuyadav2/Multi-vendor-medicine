'use client';

import { ShoppingCart } from 'lucide-react';
import { DialogShell } from '@/components/ui/dialog-shell';
import { useT } from '@/i18n/i18n-provider';

/**
 * "Are you sure you want to Checkout?" before leaving the cart (Angular:
 * DialogMatService.openConfirmDialog — a 290px Material dialog with CANCEL /
 * YES on the right). Same layout, with the item count, a clear primary
 * button, focus on YES, and Esc / backdrop to cancel.
 */
export function CheckoutConfirmDialog({
  open,
  itemCount,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  itemCount: number;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const t = useT();
  return (
    <DialogShell
      open={open}
      onClose={onCancel}
      label={t('Checkout')}
      className="m-auto w-[min(320px,calc(100vw-32px))] rounded-lg shadow-[0_11px_15px_-7px_rgb(0_0_0/20%),0_24px_38px_3px_rgb(0_0_0/14%)] backdrop:bg-black/32"
    >
      <div className="px-6 pt-6 pb-4 text-center">
        <span className="mx-auto mb-3 grid size-12 place-items-center rounded-full bg-[#fff3e6] text-brand-orange" aria-hidden>
          <ShoppingCart className="size-6" />
        </span>
        <p className="text-base font-medium text-[#212529]">{t('Are you sure you want to Checkout?')}</p>
        {itemCount > 0 && (
          <p className="mt-1 text-[13px] text-[#6c757d]">
            {itemCount} {itemCount === 1 ? t('item') : t('items')} {t('will be included in your order.')}
          </p>
        )}
      </div>
      <div className="flex justify-end gap-2.5 border-t border-[#eee] px-4 py-3">
        <button
          type="button"
          onClick={onCancel}
          className="h-9 min-w-[88px] cursor-pointer rounded px-4 text-sm font-medium tracking-[0.5px] text-[#212529] hover:bg-black/5"
        >
          {t('CANCEL')}
        </button>
        <button
          type="button"
          autoFocus
          onClick={onConfirm}
          className="h-9 min-w-[88px] cursor-pointer rounded bg-linear-to-t from-brand-orange-dark to-brand-orange-light px-4 text-sm font-semibold tracking-[0.5px] text-white hover:from-brand-orange hover:to-brand-orange focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-orange"
        >
          {t('YES')}
        </button>
      </div>
    </DialogShell>
  );
}
