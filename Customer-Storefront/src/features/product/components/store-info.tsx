'use client';

import { useState } from 'react';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { ChevronDown, ExternalLink } from 'lucide-react';
import { DialogShell } from '@/components/ui/dialog-shell';
import { ROUTES } from '@/config/routes';
import { useSession } from '@/features/auth/session-provider';
import { useT } from '@/i18n/i18n-provider';
import { errorMessage } from '@/lib/api/types';
import { cn } from '@/lib/cn';
import { notify } from '@/lib/notify';
import { useStoreFollow } from '../hooks';
import type { OpeningHours, ProductDetails } from '../types';
import { FaIcon } from './fa-icon';

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function ListIcon({ src }: { src: string }) {
  return (
    <i className="mr-[3px] inline-block align-top">
      <Image src={src} alt="" width={16} height={16} className="mr-[5px] inline w-4 align-middle" />
    </i>
  );
}

/** "08:00:00" -> "08:00": the seconds are always :00 and pushed the line past the column width. */
const shortTime = (value: string) => String(value).replace(/^(\d{1,2}:\d{2}):\d{2}$/, '$1');

function hoursText(hours: OpeningHours | undefined, closed: string) {
  return hours && hours.status === 'open' ? `${shortTime(hours.from)} - ${shortTime(hours.to)}` : closed;
}

function VendorBox({ storeId, storeName }: { storeId: number; storeName: string }) {
  const t = useT();
  const router = useRouter();
  const pathname = usePathname();
  const { session } = useSession();
  const { status, toggle } = useStoreFollow(storeId);
  const following = status.data?.following ?? false;
  const followers = status.data?.followers ?? 0;

  const onClick = () => {
    if (!session) {
      router.push(`${ROUTES.login}?returnUrl=${encodeURIComponent(pathname)}`);
      return;
    }
    toggle.mutate(!following, { onError: (error) => void notify.error(errorMessage(error)) });
  };

  return (
    <li className="mb-2.5 flex items-center gap-2.5 rounded-[10px] border border-[#ececec] bg-[#fafafa] px-3 py-2.5">
      <i className="mt-0.5 mr-[3px] inline-block self-start">
        <Image src="/images/icons/sold.png" alt="" width={19} height={17} className="mr-[5px] inline w-4" />
      </i>
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-[15px]">
          <strong>{t('Retailer')}:</strong> {storeName}
        </span>
        <span className="mt-0.5 text-[12.5px] text-[#737373]">
          <FaIcon name="users" className="mr-1 text-[#9a9a9a]" /> <b className="font-bold text-[#222]">{followers}</b>{' '}
          {followers === 1 ? t('follower') : t('followers')}
        </span>
      </div>
      <button
        type="button"
        onClick={onClick}
        aria-pressed={following}
        disabled={toggle.isPending}
        className={cn(
          'inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-[20px] border px-4 py-1.5 text-[13px] leading-[1.4] font-semibold transition-colors disabled:cursor-default disabled:opacity-70',
          following
            ? 'border-[#cfcfcf] bg-white text-black hover:enabled:border-[#bdbdbd] hover:enabled:bg-[#f2f2f2]'
            : 'border-black bg-black text-white hover:enabled:border-[#333] hover:enabled:bg-[#333]',
        )}
      >
        <FaIcon
          name={toggle.isPending ? 'spinner' : following ? 'check' : 'plus'}
          className={cn('align-middle text-[11px]', toggle.isPending && 'animate-spin')}
        />
        {following ? t('Following') : t('Follow')}
      </button>
    </li>
  );
}

/** Vendor box, address (with map), opening hours and cancellation policy (Angular: .pd-right-listing). */
export function StoreInfo({ product }: { product: ProductDetails }) {
  const t = useT();
  const [mapOpen, setMapOpen] = useState(false);
  const [hoursOpen, setHoursOpen] = useState(false);
  const address = product.store_address?.[0];
  // Angular shows a single address field.
  const addressText = address?.address_line_1 || address?.address_1 || address?.address_2 || '';
  const today = new Date().getDay();
  const hours = product.open_hours ?? [];
  const byDay = (day: number) => hours.find((item) => item.day === DAYS[day]) ?? hours[day];
  const mapQuery = encodeURIComponent([product.store_name, addressText].filter(Boolean).join(', '));
  const link = 'text-[15px] text-[#346186]';

  return (
    <div className="mt-[7px] border-b border-[#e2e2e2] pb-2.5">
      <ul>
        <VendorBox storeId={product.store_id} storeName={product.store_name ?? ''} />

        <li className="mb-[7px]">
          <ListIcon src="/images/icons/pin.svg" />
          <button type="button" onClick={() => setMapOpen(true)} className={cn(link, 'cursor-pointer text-left')}>
            <strong>{t('Location')}:</strong> {addressText}
          </button>
        </li>

        <li className="mb-[7px] flex items-start">
          <ListIcon src="/images/icons/clock.svg" />
          <div className="inline-block w-[calc(100%-28px)] align-top">
            <button
              type="button"
              onClick={() => setHoursOpen((open) => !open)}
              aria-expanded={hoursOpen}
              className={cn(
                link,
                'inline-flex max-w-full cursor-pointer flex-nowrap items-center gap-1.5 text-left whitespace-nowrap max-sm:text-[14px] max-[380px]:text-[13px] max-[340px]:gap-1 max-[340px]:text-[12px]',
              )}
            >
              <strong>{t('Store Operational Time')}:</strong>
              {/* Time and arrow stay together on the text's line (the old icon-font chevron sat below the middle). */}
              <span className="inline-flex items-center gap-1 whitespace-nowrap">
                {hoursText(byDay(today), t('Closed'))}
                <ChevronDown aria-hidden strokeWidth={3} className={cn('ml-1 size-3.5 transition-transform', hoursOpen && 'rotate-180')} />
              </span>
            </button>
            {hoursOpen && (
              <ul className="mt-2 max-w-[320px] rounded-[3px] border border-[#e2e2e2] bg-[#fafafa] px-2.5 py-2">
                {DAYS.map((day, i) => {
                  const entry = byDay(i);
                  const open = entry?.status === 'open';
                  return (
                    <li key={day} className={cn('mb-1 flex justify-between gap-4 text-[13px]', i === today && 'font-bold text-[#2874f0]')}>
                      <span>{t(day)}</span>
                      <span className={cn(!open && 'text-[#c00000]')}>{hoursText(entry, t('Closed'))}</span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </li>

        <li className="mb-[7px]">
          <ListIcon src="/images/icons/exclamation.svg" />
          {/* Angular links nowhere here; shown as text. */}
          <span className={link}> {t('Cancellation Policy')}</span>
        </li>
      </ul>

      {mapOpen && (
        <DialogShell
          open
          onClose={() => setMapOpen(false)}
          label={t('Store location')}
          className="top-1/2 left-1/2 flex h-[80vh] w-[96vw] -translate-x-1/2 -translate-y-1/2 flex-col rounded-[10px] shadow-[0_24px_80px_rgba(0,0,0,0.4)] backdrop:bg-black/60 min-[601px]:h-[520px] min-[601px]:w-[90vw] min-[601px]:max-w-[760px]"
        >
          <div className="flex shrink-0 items-center justify-between border-b border-[#e2e2e2] px-4 py-3">
            <h2 className="flex min-w-0 items-center gap-1.5 truncate text-[14px] font-semibold text-[#222]">
              <Image src="/images/icons/pin.svg" alt="" width={16} height={16} className="w-4 shrink-0" />
              {addressText}
            </h2>
            <button
              type="button"
              onClick={() => setMapOpen(false)}
              aria-label={t('Close')}
              className="ml-3 shrink-0 cursor-pointer px-1 text-[20px] leading-none text-[#555] hover:text-black"
            >
              &#x2715;
            </button>
          </div>
          {/* allowFullScreen makes Google draw its expand button (bottom right), as in Angular. */}
          <iframe
            title={t('Store location')}
            src={`https://maps.google.com/maps?q=${mapQuery}&output=embed`}
            className="w-full flex-1 border-0"
            loading="lazy"
            allowFullScreen
            referrerPolicy="no-referrer-when-downgrade"
          />
          <div className="flex shrink-0 justify-end border-t border-[#e2e2e2] px-4 py-2.5">
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${mapQuery}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#2874f0] px-3.5 py-1.5 text-[13px] font-semibold text-[#2874f0] transition-colors hover:bg-[#2874f0] hover:text-white"
            >
              <ExternalLink className="size-[13px]" aria-hidden />
              {t('Open in Google Maps')}
            </a>
          </div>
        </DialogShell>
      )}
    </div>
  );
}
