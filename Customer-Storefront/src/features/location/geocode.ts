import type { UserLocation } from './store';

type LatLng = { lat: number; lng: number };

const CITY_TYPES = ['locality', 'postal_town', 'administrative_area_level_2', 'administrative_area_level_1'];

/**
 * First address component of the given types, in priority order, looking
 * through every result: the first one is often a street or a plus code
 * ("XFMM+88") that carries no city.
 */
function pick(results: google.maps.GeocoderResult[], types: string[]) {
  for (const type of types) {
    for (const result of results) {
      const match = result.address_components.find((component) => component.types.includes(type));
      if (match) return match.long_name;
    }
  }
  return undefined;
}

/**
 * Turns geocoder results into the stored location. Angular only read
 * `locality`; rural points have none, so fall back to wider areas. The
 * previous city is kept only within the same country, so a new country never
 * shows the old city.
 */
export function toUserLocation(results: google.maps.GeocoderResult[], position: LatLng, previous: UserLocation): UserLocation {
  const country = pick(results, ['country']) ?? previous.country;
  const city = pick(results, CITY_TYPES) ?? (country === previous.country ? previous.city : country);
  return { ...previous, lat: position.lat, lng: position.lng, city, country };
}

/** Browser geolocation as a promise. Rejects if denied or unavailable. */
export function getCurrentPosition(): Promise<LatLng> {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) {
      reject(new Error('Geolocation is not supported'));
      return;
    }
    navigator.geolocation.getCurrentPosition((position) => resolve({ lat: position.coords.latitude, lng: position.coords.longitude }), reject, {
      enableHighAccuracy: false,
      timeout: 15_000,
    });
  });
}
