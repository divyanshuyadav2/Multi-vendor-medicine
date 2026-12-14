'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import Image from 'next/image';
import { env } from '@/config/env';
import { useT } from '@/i18n/i18n-provider';
import type { PinnedAddress } from '../address-options';

const PinLocationPicker = dynamic(() => import('./pin-location-picker'), { ssr: false });

interface LocationPinProps {
  /** From useAddressCascade: remembers the fields when the map opens and fills them from each pick. */
  pin: {
    start: () => { lat: number; lng: number } | null;
    apply: (address: PinnedAddress) => void;
  };
  /** Return false to keep the map closed (e.g. a mailing address that copies the permanent one). */
  onOpen?: () => boolean;
}

/**
 * Orange map-pin icon inside a "Street or avenue" field; opens the map panel.
 * The fields fill as soon as a place is picked; the map reopens on the saved pin.
 * Render it inside a `relative` wrapper around just the input. Hidden without a Maps key.
 */
export function LocationPin({ pin, onOpen }: LocationPinProps) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [start, setStart] = useState<{ lat: number; lng: number } | null>(null);
  if (!env.googleMapsApiKey) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => {
          if (!(onOpen?.() ?? true)) return;
          setStart(pin.start());
          setOpen(true);
        }}
        aria-label={t('Pin your location using the map')}
        className="group absolute top-1/2 right-[27px] h-[35px] -translate-y-1/2 cursor-pointer"
      >
        <Image src="/images/vendor/location-orange.png" alt="" width={35} height={35} className="group-hover:hidden" />
        <Image src="/images/vendor/location-blue.png" alt="" width={35} height={35} className="hidden group-hover:block" />
        <span className="pointer-events-none absolute right-0 bottom-[45px] hidden w-[200px] rounded border border-[#0022ff] bg-white p-2.5 text-left text-sm text-text group-hover:block">
          {t('Pin your location using the map')}
        </span>
      </button>
      {open && <PinLocationPicker initialPosition={start} onPick={pin.apply} onClose={() => setOpen(false)} />}
    </>
  );
}
