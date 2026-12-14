'use client';

import { useEffect } from 'react';
import { Map, Marker, useMap } from '@vis.gl/react-google-maps';
import { Button } from '@/components/ui/button';
import { DialogShell } from '@/components/ui/dialog-shell';
import { useT } from '@/i18n/i18n-provider';
import { PlaceSearch } from './place-search';

type LatLng = { lat: number; lng: number };

interface ExpandedMapDialogProps {
  open: boolean;
  onClose: () => void;
  position: LatLng;
  /** The pin moved (map click or drag). */
  onMove: (position: LatLng) => void;
  onSave: () => void;
  saving?: boolean;
  zoom?: number;
  /** A place picked in the search box on the map (same search as the panel's). */
  onSearch: (placeId: string) => void;
  searchPlaceholder: string;
}

/**
 * The full-screen "Map Guide" opened by the expand icon next to "Use my location"
 * (Angular: PinLocationPopupComponent's #addressModal, ngbModal with windowClass
 * "mapWrapper": 98% wide, the screen's height, Save Location + Close at the bottom).
 * Must render inside an APIProvider.
 */
export function ExpandedMapDialog({ open, onClose, position, onMove, onSave, saving, zoom = 19, onSearch, searchPlaceholder }: ExpandedMapDialogProps) {
  const t = useT();
  return (
    <DialogShell
      open={open}
      onClose={onClose}
      label={t('Map Guide')}
      className="inset-0 m-auto h-[calc(100dvh-20px)] open:flex w-[98vw] flex-col rounded-[0.3rem] border border-black/20 backdrop:bg-black/50"
    >
      {open && (
        <>
          <div className="flex shrink-0 items-center justify-between border-b border-[#dee2e6] px-4 py-3">
            <h2 className="text-xl leading-normal font-medium">{t('Map Guide')}</h2>
            <button
              type="button"
              onClick={onClose}
              aria-label={t('Close')}
              className="cursor-pointer px-1 text-[1.5rem] leading-none font-bold text-black opacity-50 hover:opacity-75"
            >
              &times;
            </button>
          </div>
          <div className="relative min-h-0 flex-1 p-4">
            {/* Angular pushed its search input onto the map's top-left corner (map.controls[TOP_LEFT]). */}
            <div className="absolute top-[26px] left-[26px] z-10 w-[min(360px,calc(100%-112px))] shadow-[0_2px_6px_rgba(0,0,0,0.3)]">
              <PlaceSearch placeholder={searchPlaceholder} onSelect={(placeId) => onSearch(placeId)} />
            </div>
            <Map
              defaultCenter={position}
              defaultZoom={zoom}
              streetViewControl
              mapTypeControl={false}
              fullscreenControl={false}
              gestureHandling="greedy"
              className="size-full"
              onClick={(event) => {
                const latLng = event.detail.latLng;
                if (latLng) onMove(latLng);
              }}
            >
              <Marker
                position={position}
                draggable
                onDragEnd={(event) => {
                  const latLng = event.latLng?.toJSON();
                  if (latLng) onMove(latLng);
                }}
              />
              <PanTo {...position} />
            </Map>
          </div>
          <div className="flex shrink-0 items-center justify-end gap-1 border-t border-[#dee2e6] px-3 py-3">
            <Button
              variant="link"
              loading={saving}
              onClick={onSave}
              className="h-auto rounded-[0.25rem] bg-[#007bff] px-3 py-1.5 text-base font-normal text-white hover:bg-[#0069d9] hover:no-underline"
            >
              {t('Save Location')}
            </Button>
            <Button
              variant="link"
              onClick={onClose}
              className="h-auto rounded-[0.25rem] bg-[#6c757d] px-3 py-1.5 text-base font-normal text-white hover:bg-[#5a6268] hover:no-underline"
            >
              {t('Close')}
            </Button>
          </div>
        </>
      )}
    </DialogShell>
  );
}

function PanTo({ lat, lng }: LatLng) {
  const map = useMap();
  useEffect(() => {
    map?.panTo({ lat, lng });
  }, [map, lat, lng]);
  return null;
}
