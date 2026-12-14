'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { APIProvider, Map, Marker, useMap, useMapsLibrary } from '@vis.gl/react-google-maps';
import { useQueryClient } from '@tanstack/react-query';
import { Expand, MapPin } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { env } from '@/config/env';
import { useI18n } from '@/i18n/i18n-provider';
import { notify } from '@/lib/notify';
import { getCurrentPosition, toUserLocation } from '../geocode';
import { useLocationStore, type UserLocation } from '../store';
import { ExpandedMapDialog } from './expanded-map-dialog';
import { PlaceSearch } from './place-search';

const MAP_ZOOM = 14;

/**
 * Body of the location drawer (Angular: LocationPopupComponent). Loaded only
 * when the drawer opens, so the Maps SDK stays out of the main bundle.
 */
export default function LocationPicker({ onDone }: { onDone: () => void }) {
  const { language } = useI18n();

  if (!env.googleMapsApiKey) {
    return <p className="p-5 text-[15px] text-body">Location selection is unavailable: NEXT_PUBLIC_GOOGLE_MAPS_API_KEY is not configured.</p>;
  }

  return (
    <APIProvider apiKey={env.googleMapsApiKey} language={language}>
      <PickerBody onDone={onDone} />
    </APIProvider>
  );
}

function PickerBody({ onDone }: { onDone: () => void }) {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const saved = useLocationStore((state) => state.location);
  const setLocation = useLocationStore((state) => state.setLocation);
  const geocoding = useMapsLibrary('geocoding');
  const geocoder = useMemo(() => (geocoding ? new geocoding.Geocoder() : null), [geocoding]);
  const [draft, setDraft] = useState<UserLocation>(saved);
  const [locating, setLocating] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const save = (location: UserLocation) => {
    setLocation(location);
    // Products, prices and stock depend on the country-id header.
    void queryClient.invalidateQueries();
    onDone();
  };

  const resolve = async (request: google.maps.GeocoderRequest, position?: { lat: number; lng: number }) => {
    if (!geocoder) return null;
    try {
      const { results } = await geocoder.geocode(request);
      if (!results[0]) return null;
      const point = position ?? results[0].geometry.location.toJSON();
      return toUserLocation(results, point, draft);
    } catch {
      void notify.error(t('We could not find that place. Please try another one.'));
      return null;
    }
  };

  /** The place lookup still running, so Save can wait for the new city instead of saving the old one. */
  const pending = useRef<Promise<UserLocation | null> | null>(null);
  const [resolving, setResolving] = useState(false);
  const track = async (lookup: Promise<UserLocation | null>) => {
    pending.current = lookup;
    setResolving(true);
    const next = await lookup;
    // A later pick replaces this one.
    if (pending.current !== lookup) return null;
    pending.current = null;
    setResolving(false);
    if (next) setDraft(next);
    return next;
  };

  const moveTo = async (position: { lat: number; lng: number }) => {
    setDraft((current) => ({ ...current, ...position }));
    await track(resolve({ location: position }, position));
  };

  const onSave = async () => {
    const next = pending.current ? await track(pending.current) : null;
    save(next ?? draft);
  };

  const useMyLocation = async () => {
    setLocating(true);
    try {
      const position = await getCurrentPosition();
      const next = await resolve({ location: position }, position);
      // Angular saved straight away for this button.
      save(next ?? { ...draft, ...position });
    } catch {
      void notify.warning(t('Location services are disabled. Please allow location access in your browser.'));
    } finally {
      setLocating(false);
    }
  };

  // Layout and colours follow Angular's location popup (.search-address, .detect, .action).
  const blueButton = 'h-10 w-full rounded bg-[#008ecc] px-1.5 text-sm font-normal tracking-[1px] text-white capitalize hover:no-underline';
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex min-h-0 flex-1 flex-col px-4">
        <p className="my-[15px] flex">
          <MapPin className="h-[42px] w-10 shrink-0 fill-black text-[#f6f6f7]" strokeWidth={1.5} aria-hidden />
          <span className="ml-2.5 text-sm leading-normal text-[#333]">{t('Please provide your location to see products at nearby store')}</span>
        </p>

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

        <p className="text-sm text-black/87" aria-hidden>
          {t('or')}
        </p>
        <h3 className="bg-[url(/images/icons/google_map.png)] bg-[length:24px] bg-left bg-no-repeat py-0.5 pl-10 text-sm leading-5 text-[#008ecc]">
          {t('Select location via map')}
        </h3>

        {/* Own row above the map, aligned with the buttons (Angular's box inside the map never showed). */}
        <div className="relative z-10 mt-2.5">
          <PlaceSearch placeholder={t('Type your city or pincode')} onSelect={(placeId) => void track(resolve({ placeId }))} />
        </div>
        <div className="relative mt-2.5 min-h-[240px] flex-1">
          <div className="size-full">
            <Map
              defaultCenter={{ lat: draft.lat, lng: draft.lng }}
              defaultZoom={MAP_ZOOM}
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
                position={{ lat: draft.lat, lng: draft.lng }}
                draggable
                onDragEnd={(event) => {
                  const latLng = event.latLng?.toJSON();
                  if (latLng) void moveTo(latLng);
                }}
              />
              <PanTo lat={draft.lat} lng={draft.lng} />
            </Map>
          </div>
        </div>

        {/* The chosen place, so it's clear what Save will store. */}
        <p className="mt-2 flex items-center gap-1.5 text-sm text-[#333]" aria-live="polite">
          <MapPin className="size-4 shrink-0 text-brand-orange" aria-hidden />
          {resolving ? t('Finding place…') : [draft.city, draft.country].filter(Boolean).join(', ')}
        </p>
      </div>

      <div className="bg-white px-4 py-2">
        <Button variant="link" className={blueButton} loading={resolving} onClick={() => void onSave()}>
          {t('Save Location')}
        </Button>
      </div>
      <ExpandedMapDialog
        open={expanded}
        onClose={() => setExpanded(false)}
        position={{ lat: draft.lat, lng: draft.lng }}
        onMove={(point) => void moveTo(point)}
        onSave={() => void onSave()}
        saving={resolving}
        zoom={MAP_ZOOM}
        onSearch={(placeId) => void track(resolve({ placeId }))}
        searchPlaceholder={t('Type your city or pincode')}
      />
    </div>
  );
}

/** Keeps the map centred on the chosen point when it changes from search or geolocation. */
function PanTo({ lat, lng }: { lat: number; lng: number }) {
  const map = useMap();
  useEffect(() => {
    map?.panTo({ lat, lng });
  }, [map, lat, lng]);
  return null;
}
