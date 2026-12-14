'use client';

import { useEffect, useMemo, useState } from 'react';
import { APIProvider, Map, Marker, useMapsLibrary } from '@vis.gl/react-google-maps';
import { Navigation } from 'lucide-react';
import { Spinner } from '@/components/ui/spinner';
import { CloseButton, Drawer } from '@/components/ui/drawer';
import { env } from '@/config/env';
import { useI18n } from '@/i18n/i18n-provider';
import { notify } from '@/lib/notify';

type LatLng = { lat: number; lng: number };

interface StoreMapDrawerProps {
  /** The store's address; null = closed. */
  address: string | null;
  onClose: () => void;
}

/**
 * "See Store on Map" (Angular: PinLocationPopupComponent with storeLocation):
 * the store's address on a map, with a link to directions in Google Maps.
 */
export function StoreMapDrawer({ address, onClose }: StoreMapDrawerProps) {
  const { t, language } = useI18n();
  if (!env.googleMapsApiKey) return null;
  return (
    <Drawer open={address !== null} onClose={onClose} label={t('Map Guide')} side="right" className="w-[400px] bg-[#f6f6f7]">
      <div className="flex h-[41px] shrink-0 items-center justify-between px-4">
        <h2 className="text-lg leading-5 font-normal text-black">{t('Map Guide')}</h2>
        <CloseButton onClick={onClose} className="size-8 rounded-none text-black hover:bg-transparent [&_svg]:size-4" />
      </div>
      {address !== null && (
        <APIProvider apiKey={env.googleMapsApiKey} language={language}>
          <StoreMap address={address} onNotFound={onClose} />
        </APIProvider>
      )}
    </Drawer>
  );
}

function StoreMap({ address, onNotFound }: { address: string; onNotFound: () => void }) {
  const { t } = useI18n();
  const geocoding = useMapsLibrary('geocoding');
  const geocoder = useMemo(() => (geocoding ? new geocoding.Geocoder() : null), [geocoding]);
  const [found, setFound] = useState<{ address: string; position: LatLng } | null>(null);

  useEffect(() => {
    if (!geocoder) return;
    let cancelled = false;
    geocoder
      .geocode({ address })
      .then(({ results }) => {
        if (cancelled) return;
        const location = results[0]?.geometry.location;
        if (!location) throw new Error('not found');
        setFound({ address, position: location.toJSON() });
      })
      .catch(() => {
        if (cancelled) return;
        void notify.toast(t('Store not found on the map'), 'error');
        onNotFound();
      });
    return () => {
      cancelled = true;
    };
  }, [geocoder, address, onNotFound, t]);

  const position = found?.address === address ? found.position : null;

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 px-4 pb-4">
      <div className="flex items-center justify-between gap-3 rounded bg-white p-3 shadow-sm">
        <div className="min-w-0">
          <p className="text-[15px] font-semibold text-ink">{t('Store Location is')}</p>
          <p className="truncate text-sm text-body" title={address}>
            {address}
          </p>
        </div>
        {position && (
          <a
            href={`https://www.google.com/maps/dir/?api=1&destination=${position.lat},${position.lng}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex shrink-0 flex-col items-center gap-0.5 text-xs font-semibold text-[#0a8f3c] hover:no-underline"
          >
            <span className="grid size-9 place-items-center rounded-full bg-[#e7f7ed]">
              <Navigation className="size-5 fill-current" aria-hidden />
            </span>
            {t('Navigate to Store')}
          </a>
        )}
      </div>
      <div className="relative min-h-[300px] flex-1 overflow-hidden rounded bg-neutral-200">
        {position ? (
          <Map defaultCenter={position} defaultZoom={15} gestureHandling="greedy" disableDefaultUI zoomControl className="size-full">
            <Marker position={position} title={address} />
          </Map>
        ) : (
          <div className="grid size-full place-items-center">
            <Spinner className="size-6 text-brand-orange" />
          </div>
        )}
      </div>
    </div>
  );
}
