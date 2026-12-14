import type { AddressFormValues } from './schema';
import type { State } from './types';
import { INDIA_ID } from './utils';

type Component = google.maps.GeocoderAddressComponent;

export interface PlaceFill {
  /** Null when the place is outside India: only the street, building and PIN code are used. */
  country_id: string | null;
  address: string;
  address_1: string;
  zip_code: string;
  state_id: string;
  city: string;
}

/**
 * Case- and accent-insensitive compare that ignores Google's decorations:
 * "Pune District" === "Pune", "Andheri, Mumbai" === "Andheri".
 */
function same(a: string | undefined, b: string | undefined) {
  const norm = (value = '') =>
    value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/,.*$/, '')
      .replace(/\s+(division|district)$/i, '')
      .trim()
      .toLowerCase();
  return Boolean(a && b) && norm(a) === norm(b);
}

/** Area components that may be borrowed from another result (never street numbers or names, which belong to one address). */
const AREA_TYPES = new Set([
  'administrative_area_level_1',
  'administrative_area_level_2',
  'administrative_area_level_3',
  'locality',
  'sublocality_level_1',
  'sublocality_level_2',
  'neighborhood',
  'postal_code',
]);

/**
 * Google's best reverse-geocode result often lacks the district or locality
 * that its lower-ranked results carry: keep the best result and add the area
 * types it is missing from the others.
 */
export function withMissingComponents(results: google.maps.GeocoderResult[]): google.maps.GeocoderResult | null {
  const [best, ...rest] = results;
  if (!best) return null;
  const components = [...best.address_components];
  const has = (type: string) => components.some((c) => c.types.includes(type));
  const routeOf = (result: google.maps.GeocoderResult) => result.address_components.find((c) => c.types.includes('route'))?.long_name;
  const route = routeOf(best);
  for (const result of rest)
    for (const component of result.address_components) {
      const type = component.types.find((t) => t !== 'political');
      // A building name only counts when it is on the same street as the pin.
      const building = (type === 'premise' || type === 'subpremise') && Boolean(route) && routeOf(result) === route;
      if (type && (AREA_TYPES.has(type) || building) && !has(type)) components.push(component);
    }
  return { ...best, address_components: components };
}

/**
 * Maps a Google place / reverse-geocode result onto the address form, the way
 * Angular's onGooglePlaceSelected + applyPendingPlaceData (and the pin popup's
 * fillInAddress) did. `states` must be the list for the place's country.
 */
export function placeToForm(components: Component[], fallbackName: string, states: State[]): PlaceFill {
  const get = (...types: string[]) => {
    for (const type of types) {
      const match = components.find((c) => c.types.includes(type));
      if (match) return match.long_name;
    }
    return '';
  };

  const countryShort = components.find((c) => c.types.includes('country'))?.short_name?.toUpperCase();
  const country_id = countryShort === 'IN' ? INDIA_ID : null;

  const route = get('route');
  const fill: PlaceFill = {
    country_id,
    address: [get('street_number'), route].filter(Boolean).join(' ') || fallbackName,
    address_1: [get('subpremise'), get('premise')].filter(Boolean).join(' '),
    zip_code: get('postal_code'),
    state_id: '',
    city: '',
  };

  if (country_id === INDIA_ID) {
    const state = states.find((s) => same(s.state_name, get('administrative_area_level_1')));
    // Prefer the state's own district name; otherwise keep Google's city.
    const candidates = [get('administrative_area_level_3'), get('administrative_area_level_2'), get('locality')];
    const district = state?.districts?.find((d) => candidates.some((name) => same(d.name, name)));
    fill.state_id = state ? String(state.id) : '';
    fill.city = district?.name ?? get('locality', 'administrative_area_level_2');
  }
  return fill;
}

/**
 * Form fields to set from a fill: the country's dependent fields are always replaced.
 * `replaceAll` (a map pin) also empties the street, building and zip code when the
 * place has none, so nothing from an earlier place is left behind; otherwise (a
 * street suggestion) they change only when found.
 */
export function fillToValues(fill: PlaceFill, current: AddressFormValues, replaceAll = false): Partial<AddressFormValues> {
  const values: Partial<AddressFormValues> = {};
  if (fill.country_id && fill.country_id !== current.country_id) values.country_id = fill.country_id;
  values.address = fill.address || (replaceAll ? '' : current.address);
  if (fill.address_1 || replaceAll) values.address_1 = fill.address_1;
  if (fill.zip_code || replaceAll) values.zip_code = fill.zip_code;
  if (fill.country_id) {
    values.state_id = fill.state_id;
    values.city = fill.city;
  }
  return values;
}
