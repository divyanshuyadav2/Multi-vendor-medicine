'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Map, Marker, useMap, useMapsLibrary } from '@vis.gl/react-google-maps';
import { Expand } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { CloseButton, Drawer } from '@/components/ui/drawer';
import { getCurrentPosition } from '@/features/location/geocode';
import { ExpandedMapDialog } from '@/features/location/components/expanded-map-dialog';
import { PlaceSearch } from '@/features/location/components/place-search';
import { useLocationStore } from '@/features/location/store';
import { useT } from '@/i18n/i18n-provider';
import { withMissingComponents } from '../place-fill';
import { notify } from '@/lib/notify';

type LatLng = { lat: number; lng: number };

interface PinLocationDrawerProps {
  open: boolean;
  onClose: () => void;
  /** The reverse-geocoded pin, on "Save Location". */
  onSave: (result: google.maps.GeocoderResult) => void;
  /** Where the pin starts, e.g. the location saved earlier; defaults to the shopper's chosen location. */
  initialPosition?: LatLng | null;
  /** Called with every place picked on the map (before "Save Location"), so the form fills as you go. */
  onPreview?: (result: google.maps.GeocoderResult) => void;
}

/**
 * Angular's PinLocationPopupComponent: a right-hand "Map Guide" panel to drop a
 * pin, reverse-geocoded into the address form. Must render inside an APIProvider.
 */
export function PinLocationDrawer({ open, onClose, onSave, initialPosition, onPreview }: PinLocationDrawerProps) {
  const t = useT();
  return (
    <Drawer open={open} onClose={onClose} label={t('Map Guide')} side="right" className="w-[360px] bg-[#f6f6f7] backdrop:bg-transparent">
      <div className="flex h-[41px] shrink-0 items-center justify-between px-4">
        <h2 className="text-lg leading-5 font-normal text-black">{t('Map Guide')}</h2>
        <CloseButton onClick={onClose} className="size-8 rounded-none text-black hover:bg-transparent [&_svg]:size-4" />
      </div>
      {open && <PinBody onSave={onSave} onClose={onClose} onPreview={onPreview} initialPosition={initialPosition ?? null} />}
    </Drawer>
  );
}

function PinBody({
  onSave,
  onClose,
  onPreview,
  initialPosition,
}: {
  onSave: (result: google.maps.GeocoderResult) => void;
  onClose: () => void;
  onPreview?: (result: google.maps.GeocoderResult) => void;
  initialPosition: LatLng | null;
}) {
  const t = useT();
  const saved = useLocationStore((state) => state.location);
  const geocoding = useMapsLibrary('geocoding');
  const geocoder = useMemo(() => (geocoding ? new geocoding.Geocoder() : null), [geocoding]);
  const [position, setPosition] = useState<LatLng>(() => initialPosition ?? { lat: saved.lat, lng: saved.lng });
  const [result, setResult] = useState<google.maps.GeocoderResult | null>(null);
  const [locating, setLocating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const reverse = async (point: LatLng) => {
    if (!geocoder) return null;
    try {
      const { results } = await geocoder.geocode({ location: point });
      // Skip bare plus codes ("XFMM+88C") when a real address is available, and fill its gaps from the other results.
      const best = results.find((r) => !r.types.includes('plus_code')) ?? results[0];
      return best ? withMissingComponents([best, ...results.filter((r) => r !== best)]) : null;
    } catch {
      return null;
    }
  };

  /** A new place was picked: show it, and fill the form right away. */
  const pick = (found: google.maps.GeocoderResult | null) => {
    setResult(found);
    if (found) onPreview?.(found);
  };

  const moveTo = async (point: LatLng) => {
    setPosition(point);
    pick(await reverse(point));
  };

  // Reopened on a saved pin: show its address straight away.
  const shownInitial = useRef(false);
  useEffect(() => {
    if (!geocoder || !initialPosition || shownInitial.current) return;
    shownInitial.current = true;
    void reverse(initialPosition).then((found) => found && setResult((current) => current ?? found));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, when the geocoder is ready
  }, [geocoder]);

  const searchPlace = async (placeId: string) => {
    if (!geocoder) return;
    try {
      const { results } = await geocoder.geocode({ placeId });
      const first = results[0];
      if (!first) return;
      setPosition(first.geometry.location.toJSON());
      pick(first);
    } catch {
      void notify.toast(t('We could not find that place. Please try another one.'), 'error');
    }
  };

  const useMyLocation = async () => {
    setLocating(true);
    try {
      await moveTo(await getCurrentPosition());
    } catch {
      void notify.toast(t('Location services are disabled'), 'error');
    } finally {
      setLocating(false);
    }
  };

  const save = async () => {
    setSaving(true);
    const pinned = result ?? (await reverse(position));
    setSaving(false);
    if (!pinned) {
      void notify.toast(t('We could not find that place. Please try another one.'), 'error');
      return;
    }
    onSave(pinned);
    onClose();
  };

  // Same look as the location drawer (Angular .search-address, .detect, .action).
  const blueButton = 'h-10 w-full rounded bg-[#008ecc] px-1.5 text-sm font-normal tracking-[1px] text-white capitalize hover:no-underline';
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="mx-0 flex min-h-0 flex-1 flex-col rounded bg-white p-4">
        <Button variant="link" className={blueButton} loading={locating} onClick={useMyLocation} disabled={!geocoder}>
          {t('Use my location')}
        </Button>
        {/* Angular's zoom_out_map icon: opens the full-screen Map Guide. */}
        <button
          type="button"
          onClick={() => setExpanded(true)}
          disabled={!geocoder}
          title={t('Expand map')}
          aria-label={t('Expand map')}
          className="mt-3 ml-auto block cursor-pointer text-black/87 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Expand className="size-6" aria-hidden />
        </button>
        <div className="relative my-2.5 h-px bg-black/10" aria-hidden>
          <span className="absolute top-[-8px] left-[45%] bg-white px-3 text-xs leading-4 text-black/50">{t('or')}</span>
        </div>
        <h3 className="bg-[url(/images/icons/google_map.png)] bg-[length:24px] bg-left bg-no-repeat py-0.5 pl-10 text-sm leading-5 text-[#008ecc]">
          {t('Select location via map')}
        </h3>
        <div className="relative z-10 mt-2.5">
          <PlaceSearch placeholder={t('Type your city or postcode')} onSelect={(placeId) => void searchPlace(placeId)} />
        </div>
        <div className="relative mt-2.5 min-h-[240px] flex-1">
          <Map
            defaultCenter={position}
            defaultZoom={18}
            streetViewControl={false}
            mapTypeControl={false}
            fullscreenControl={false}
            gestureHandling="greedy"
            onClick={(event) => {
              const latLng = event.detail.latLng;
              if (latLng) void moveTo(latLng);
            }}
          >
            <Marker
              position={position}
              draggable
              onDragEnd={(event) => {
                const latLng = event.latLng?.toJSON();
                if (latLng) void moveTo(latLng);
              }}
            />
            <PanTo {...position} />
          </Map>
        </div>
        <p className="mt-2 min-h-5 text-xs leading-5 text-black/60" aria-live="polite">
          {result?.formatted_address}
        </p>
      </div>
      <div className="bg-white px-4 py-2">
        <Button variant="link" className={blueButton} loading={saving} onClick={save} disabled={!geocoder}>
          {t('Save Location')}
        </Button>
      </div>
      <ExpandedMapDialog
        open={expanded}
        onClose={() => setExpanded(false)}
        position={position}
        onMove={(point) => void moveTo(point)}
        onSave={() => void save()}
        saving={saving}
        onSearch={(placeId) => void searchPlace(placeId)}
        searchPlaceholder={t('Type your city or postcode')}
      />
    </div>
  );
}

function PanTo({ lat, lng }: LatLng) {
  const map = useMap();
  useEffect(() => {
    map?.panTo({ lat, lng });
  }, [map, lat, lng]);
  return null;
}
