'use client';

import { useState } from 'react';
import { DialogShell } from '@/components/ui/dialog-shell';
import { CloseButton } from '@/components/ui/drawer';
import { useT } from '@/i18n/i18n-provider';

/** "Cancellation & return policy ℹ️" link + the policy pop-up (Angular: PolicyDialogComponent). */
export function PolicyLink({ className }: { className?: string }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={className ?? 'mt-2.5 block cursor-pointer text-[12.5px] text-[#0066c0] italic hover:underline'}
      >
        {t('Cancellation & return policy')} <span aria-hidden>ℹ️</span>
      </button>
      <DialogShell
        open={open}
        onClose={() => setOpen(false)}
        label={t('Cancellation Policy')}
        className="inset-0 m-auto h-fit max-h-[90dvh] w-[790px] max-w-[calc(100vw-32px)] overflow-y-auto rounded-lg p-6 shadow-2xl"
      >
        <CloseButton onClick={() => setOpen(false)} className="absolute top-3 right-3 size-9" />
        <div className="space-y-3 pr-8 text-sm leading-relaxed text-body">
          <h2 className="text-2xl font-semibold text-ink">{t('Cancellation Policy')}</h2>
          <p>{t('We understand that sometimes you may need to cancel an order. We are here to help you with our cancellation policy.')}</p>
          <ul className="list-disc space-y-1.5 pl-5">
            <li>{t('If the payment was made online, the refund will be processed back to the original payment method within a specified period.')}</li>
            <li>
              {t('If you paid with cash on delivery (COD), the refund will be provided through a suitable alternative method, such as bank transfer or check.')}
            </li>
            <li>{t("Refund processing times may vary based on your payment method and your bank's policies.")}</li>
          </ul>
          <h3 className="pt-1 text-lg font-semibold text-ink">{t('Contact Us')}</h3>
          <p>
            {t(
              'If you have any questions or need assistance with your cancellation or refund, please contact our customer support team. We are here to assist you.',
            )}
          </p>
          <p>{t('Thank you for shopping with us!')}</p>
        </div>
      </DialogShell>
    </>
  );
}
