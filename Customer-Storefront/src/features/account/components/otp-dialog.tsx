'use client';

import { useState } from 'react';
import { X } from 'lucide-react';
import { DialogShell } from '@/components/ui/dialog-shell';
import { Spinner } from '@/components/ui/spinner';
import { useT } from '@/i18n/i18n-provider';
import { errorMessage } from '@/lib/api/types';
import { notify } from '@/lib/notify';

/**
 * "Enter verification code" after changing the email or phone number
 * (Angular: ProfileUpdateOtpPopupComponent). Mounted only while open, so
 * the code starts empty every time.
 */
export function OtpDialog({
  sentTo,
  busy,
  onVerify,
  onClose,
}: {
  /** Shown as "We have sent a 6 digit code to …". */
  sentTo: string;
  busy: boolean;
  /** Resolves with the success message; rejects with the API error. */
  onVerify: (otp: string) => Promise<string | undefined>;
  onClose: () => void;
}) {
  const t = useT();
  const [otp, setOtp] = useState('');
  const verify = async () => {
    if (otp.length < 6) return void notify.toast(t('Please enter 6 digit code'), 'warning');
    try {
      const message = await onVerify(otp);
      onClose();
      void notify.toast(message || t('Verified successfully'), 'success');
    } catch (error) {
      void notify.toast(errorMessage(error), 'error');
    }
  };

  return (
    <DialogShell open onClose={onClose} label={t('Enter verification code')} className="m-auto w-[min(420px,calc(100vw-32px))] rounded-xl">
      <div className="flex items-center justify-between px-6 pt-5">
        <h2 className="text-xl leading-[1.3] font-semibold text-[#222] max-sm:text-lg">{t('Enter verification code')}</h2>
        <button type="button" onClick={onClose} aria-label={t('Close')} className="cursor-pointer p-1 text-[#666] hover:text-black">
          <X className="size-4" aria-hidden />
        </button>
      </div>
      <div className="px-6 py-5">
        <p className="mb-4 text-center text-sm text-[#555]">
          {t('We have sent a 6 digit code to')} <strong className="text-[#222]">{sentTo}</strong>
        </p>
        <input
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          placeholder="------"
          aria-label={t('Verification code')}
          disabled={busy}
          autoFocus
          value={otp}
          onChange={(event) => setOtp(event.target.value.replace(/\D/g, '').slice(0, 6))}
          onKeyDown={(event) => event.key === 'Enter' && void verify()}
          className="mx-auto block h-[52px] w-full max-w-[260px] rounded-lg border border-[#ccc] px-3 text-center text-2xl font-semibold tracking-[10px] text-[#222] placeholder:text-[#ccc] focus:border-brand-orange focus:outline-none"
        />
      </div>
      <div className="flex justify-end gap-3 border-t border-[#eee] px-6 py-4">
        <button type="button" onClick={onClose} className="h-[42px] cursor-pointer rounded-full border border-[#ccc] px-6 text-base font-semibold text-[#555]">
          {t('Cancel')}
        </button>
        <button
          type="button"
          onClick={() => void verify()}
          disabled={busy}
          className="inline-flex h-[42px] cursor-pointer items-center gap-2 rounded-full bg-brand-orange px-6 text-base font-bold whitespace-nowrap text-white disabled:cursor-not-allowed disabled:opacity-70"
        >
          {t('Verify OTP')}
          {busy && <Spinner className="size-4" />}
        </button>
      </div>
    </DialogShell>
  );
}
