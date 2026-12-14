'use client';

import { APIProvider } from '@vis.gl/react-google-maps';
import { useQueryClient } from '@tanstack/react-query';
import { env } from '@/config/env';
import { PinLocationDrawer } from '@/features/address/components/pin-location-drawer';
import { statesQuery } from '@/features/address/hooks';
import { placeToForm } from '@/features/address/place-fill';
import { PANAMA_ID } from '@/features/address/utils';
import { useI18n } from '@/i18n/i18n-provider';
import { notify } from '@/lib/notify';
import type { PinnedAddress } from '../address-options';

interface PinLocationPickerProps {
  onClose: () => void;
  /** Called with every place picked, and again on "Save Location". */
  onPick: (address: PinnedAddress) => void;
  /** The pin saved in the form, so the map reopens on it. */
  initialPosition: { lat: number; lng: number } | null;
}

/** The map panel behind LocationPin, loaded on first open so the Maps SDK stays out of the page bundle. */
export default function PinLocationPicker({ onClose, onPick, initialPosition }: PinLocationPickerProps) {
  const { t, language } = useI18n();
  const queryClient = useQueryClient();

  /** Turns a picked place into the vendor address fields; null (with a toast) outside Panama. */
  const toAddress = async (result: google.maps.GeocoderResult): Promise<PinnedAddress | null> => {
    const states = await queryClient.fetchQuery(statesQuery(PANAMA_ID, language)).catch(() => []);
    const fill = placeToForm(result.address_components, '', states);
    if (fill.country_id !== PANAMA_ID) {
      void notify.toast(t('You are not in Panama'), 'error');
      return null;
    }
    const { lat, lng } = result.geometry.location.toJSON();
    const route = result.address_components.find((c) => c.types.includes('route'))?.long_name;
    return {
      state: states.find((state) => String(state.id) === fill.state_id)?.state_name ?? '',
      district: fill.city,
      township: fill.township,
      // No neighbourhood found: leave it empty rather than repeating the street.
      neighborhood: fill.neighbourhood === route ? '' : fill.neighbourhood,
      building: fill.address_1,
      street: fill.address,
      lat,
      lng,
    };
  };
  const pick = async (result: google.maps.GeocoderResult) => {
    const address = await toAddress(result);
    if (address) onPick(address);
  };

  return (
    <APIProvider apiKey={env.googleMapsApiKey} language={language}>
      <PinLocationDrawer
        open
        onClose={onClose}
        initialPosition={initialPosition}
        onPreview={(result) => void pick(result)}
        onSave={(result) => void pick(result)}
      />
    </APIProvider>
  );
}
