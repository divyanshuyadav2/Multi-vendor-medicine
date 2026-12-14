'use client';

import { useEffect, useState } from 'react';
import { Copy, Download, Eye, EyeOff, QrCode, X } from 'lucide-react';
import { DialogShell } from '@/components/ui/dialog-shell';
import { useT } from '@/i18n/i18n-provider';
import { cn } from '@/lib/cn';
import { notify } from '@/lib/notify';

const mask = (otp: string) => '•'.repeat(Math.max(4, otp.length));
const iconButton = 'grid size-[26px] shrink-0 cursor-pointer place-items-center rounded-md transition-colors';

function useCopyOtp() {
  const t = useT();
  return (otp: string) =>
    navigator.clipboard?.writeText(otp).then(
      () => void notify.toast(t('Pickup OTP copied')),
      () => void notify.toast(t('Unable to copy OTP'), 'error'),
    );
}

/** The pickup code with show / hide, QR and copy (Angular: .otp in the order card). */
export function PickupOtp({ otp, orderNumber }: { otp: string; orderNumber: string }) {
  const t = useT();
  const copy = useCopyOtp();
  const [visible, setVisible] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  return (
    <div
      title={t('Show this code at the store to collect your order')}
      className="flex min-w-[150px] shrink-0 flex-col gap-0.5 rounded-lg border border-dashed border-[#f0b27a] bg-white py-[7px] pr-2 pl-3 max-md:ml-[46px]"
    >
      <span className="text-[10px] font-bold tracking-[0.6px] text-brand-orange uppercase">{t('Pickup OTP')}</span>
      {otp ? (
        <div className="flex items-center gap-1">
          <span className={cn('flex-1 font-mono text-[17px] font-bold tracking-[3px]', visible ? 'text-brand-navy' : 'text-[#b0b6bf]')}>
            {visible ? otp : mask(otp)}
          </span>
          <button
            type="button"
            onClick={() => setVisible(!visible)}
            aria-label={visible ? t('Hide OTP') : t('Show OTP')}
            className={cn(iconButton, 'bg-[#f3f7fa] text-[#356186] hover:bg-[#356186] hover:text-white')}
          >
            {visible ? <EyeOff className="size-[15px]" aria-hidden /> : <Eye className="size-[15px]" aria-hidden />}
          </button>
          <button
            type="button"
            onClick={() => setQrOpen(true)}
            aria-label={t('Show QR code')}
            title={t('Show QR code')}
            className={cn(iconButton, 'bg-[#fdebd8] text-brand-orange hover:bg-brand-orange hover:text-white')}
          >
            <QrCode className="size-[15px]" aria-hidden />
          </button>
          {visible && (
            <button
              type="button"
              onClick={() => copy(otp)}
              aria-label={t('Copy OTP')}
              className={cn(iconButton, 'bg-[#f3f7fa] text-[#356186] hover:bg-[#356186] hover:text-white')}
            >
              <Copy className="size-[14px]" aria-hidden />
            </button>
          )}
        </div>
      ) : (
        <span className="text-xs text-[#6b7280]">{t('Available when ready')}</span>
      )}
      {otp && <QrPassDialog open={qrOpen} onClose={() => setQrOpen(false)} otp={otp} orderNumber={orderNumber} />}
    </div>
  );
}

/** "Self Pickup Pass": the code as a QR the store scans, with Save (Angular: .qr-modal). */
function QrPassDialog({ open, onClose, otp, orderNumber }: { open: boolean; onClose: () => void; otp: string; orderNumber: string }) {
  const t = useT();
  const copy = useCopyOtp();
  const [qr, setQr] = useState<{ otp: string; url: string } | null>(null);
  const [showOtp, setShowOtp] = useState(false);
  const url = qr?.otp === otp ? qr.url : '';

  useEffect(() => {
    if (!open || url) return;
    let cancelled = false;
    // The store's scanner reads the bare code (Angular buildQrPayload).
    import('qrcode')
      .then((QRCode) => QRCode.toDataURL(otp, { width: 560, margin: 1, errorCorrectionLevel: 'M', color: { dark: '#153450', light: '#ffffff' } }))
      .then((dataUrl) => !cancelled && setQr({ otp, url: dataUrl }))
      .catch(() => !cancelled && void notify.toast(t('Unable to generate QR code'), 'error'));
    return () => {
      cancelled = true;
    };
  }, [open, otp, url, t]);

  /** A 420×540 card: header, QR, order number and code (Angular saveQr). */
  const save = () => {
    if (!url) return;
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 420;
      canvas.height = 540;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, 420, 540);
      ctx.fillStyle = '#153450';
      ctx.fillRect(0, 0, 420, 64);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 20px Arial, sans-serif';
      ctx.fillText(t('Self Pickup Pass'), 210, 40);
      ctx.drawImage(image, 60, 88, 300, 300);
      ctx.fillStyle = '#565959';
      ctx.font = '15px Arial, sans-serif';
      ctx.fillText(`${t('Order #')}${orderNumber}`, 210, 420);
      ctx.fillStyle = '#f07906';
      ctx.font = 'bold 13px Arial, sans-serif';
      ctx.fillText(t('Pickup OTP').toUpperCase(), 210, 452);
      ctx.fillStyle = '#153450';
      ctx.font = 'bold 30px monospace';
      ctx.fillText(otp, 210, 488);
      ctx.fillStyle = '#9ca3af';
      ctx.font = '12px Arial, sans-serif';
      ctx.fillText(t('Show this at the store to collect your order'), 210, 520);
      const link = document.createElement('a');
      link.href = canvas.toDataURL('image/png');
      link.download = `pickup-qr-${orderNumber}.png`;
      link.click();
      void notify.toast(t('QR code saved'));
    };
    image.src = url;
  };

  const close = () => {
    setShowOtp(false);
    onClose();
  };

  return (
    <DialogShell
      open={open}
      onClose={close}
      label={t('Self Pickup Pass')}
      className="inset-0 m-auto h-fit max-h-[92dvh] w-[360px] max-w-[calc(100vw-32px)] overflow-y-auto rounded-2xl text-center shadow-[0_20px_60px_rgba(0,0,0,0.2)] backdrop:bg-[#0f1111]/50"
    >
      <div className="relative rounded-t-2xl bg-linear-135 from-brand-navy to-[#356186] px-5 pt-[18px] pb-4 text-white">
        <button
          type="button"
          onClick={close}
          aria-label={t('Close')}
          className="absolute top-3 right-3 grid size-[30px] cursor-pointer place-items-center rounded-full bg-white/20 hover:bg-white/30"
        >
          <X className="size-4" aria-hidden />
        </button>
        <span className="text-[11px] font-bold tracking-[0.8px] text-[#ffb35c] uppercase">{t('Self Pickup Pass')}</span>
        <p className="mt-0.5 text-[15px] font-bold">
          {t('Order #')}
          {orderNumber}
        </p>
      </div>

      <div className="mx-auto mt-5 mb-2 grid size-[220px] place-items-center rounded-xl border border-[#eceef1] p-2.5">
        {url ? (
          // eslint-disable-next-line @next/next/no-img-element -- a generated data: URL
          <img src={url} alt={t('Pickup QR code')} className="size-full" />
        ) : (
          <span className="size-[30px] animate-spin rounded-full border-[3px] border-[#e6eef5] border-t-[#356186]" />
        )}
      </div>
      <p className="mx-6 mb-3.5 text-xs leading-snug text-[#6b7280]">{t('Let the store scan this code, or tell them the OTP below.')}</p>

      <div className="mx-5 rounded-[10px] border border-dashed border-[#f0b27a] bg-[#fffaf5] px-3 py-2.5">
        <span className="text-[10px] font-bold tracking-[0.6px] text-brand-orange uppercase">{t('Pickup OTP')}</span>
        <div className="mt-0.5 flex items-center justify-center gap-1.5">
          <span className={cn('font-mono text-2xl font-extrabold tracking-[5px]', showOtp ? 'text-brand-navy' : 'text-[#b0b6bf]')}>
            {showOtp ? otp : mask(otp)}
          </span>
          <button
            type="button"
            onClick={() => setShowOtp(!showOtp)}
            aria-label={showOtp ? t('Hide OTP') : t('Show OTP')}
            className={cn(iconButton, 'bg-[#f3f7fa] text-[#356186] hover:bg-[#356186] hover:text-white')}
          >
            {showOtp ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
          </button>
          {showOtp && (
            <button
              type="button"
              onClick={() => copy(otp)}
              aria-label={t('Copy OTP')}
              className={cn(iconButton, 'bg-[#f3f7fa] text-[#356186] hover:bg-[#356186] hover:text-white')}
            >
              <Copy className="size-[15px]" aria-hidden />
            </button>
          )}
        </div>
      </div>

      <div className="flex gap-2.5 px-5 pt-4 pb-5">
        <button
          type="button"
          onClick={close}
          className="h-[42px] flex-1 cursor-pointer rounded-[10px] border border-[#d5d9d9] bg-white text-[13.5px] font-bold text-[#0f1111] hover:bg-[#f5f7f9]"
        >
          {t('Close')}
        </button>
        <button
          type="button"
          onClick={save}
          disabled={!url}
          className="inline-flex h-[42px] flex-[1.4] cursor-pointer items-center justify-center gap-1.5 rounded-[10px] bg-brand-orange text-[13.5px] font-bold text-white hover:enabled:bg-[#d96c00] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Download className="size-4" aria-hidden />
          {t('Save QR')}
        </button>
      </div>
    </DialogShell>
  );
}
