'use client';

import dynamic from 'next/dynamic';
import { CloseButton, Drawer } from '@/components/ui/drawer';
import { Spinner } from '@/components/ui/spinner';
import { useT } from '@/i18n/i18n-provider';

const LocationPicker = dynamic(() => import('./location-picker'), {
  ssr: false,
  loading: () => (
    <div className="grid flex-1 place-items-center">
      <Spinner className="size-8 text-brand-orange" />
    </div>
  ),
});

export function LocationDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useT();

  return (
    // Angular: 360px light-grey panel, no page dimming, 41px header with a small black close icon.
    <Drawer open={open} onClose={onClose} label={t('Map Guide')} side="right" className="w-[360px] bg-[#f6f6f7] backdrop:bg-transparent">
      <div className="flex h-[41px] shrink-0 items-center justify-between px-4">
        <h2 className="text-lg leading-5 font-normal text-black">{t('Map Guide')}</h2>
        <CloseButton onClick={onClose} className="size-8 rounded-none text-black hover:bg-transparent [&_svg]:size-4" />
      </div>
      {open && <LocationPicker onDone={onClose} />}
    </Drawer>
  );
}
