'use client';

import { useMemo } from 'react';
import { useWatch, type FieldPath, type FieldPathByValue, type FieldValues, type PathValue, type UseFormReturn } from 'react-hook-form';
import { useStates } from '@/features/address/hooks';
import { withCurrent } from '@/features/address/utils';

/** A dropped pin, reverse-geocoded onto the Panama address fields (names, as the vendor forms store them). */
export interface PinnedAddress {
  state: string;
  district: string;
  township: string;
  neighborhood: string;
  street: string;
  /** Building / floor / unit, when Google knows it. */
  building: string;
  lat: number;
  lng: number;
}

/** Province -> district -> township option names for one country (the forms store names, not ids). */
function useAddressOptions(countryId: string, state: string, district: string, township: string) {
  const { data: states } = useStates(countryId);
  return useMemo(() => {
    const districts = states?.find((item) => item.state_name === state)?.districts ?? [];
    const townships = districts.find((item) => item.name === district)?.townships ?? [];
    return {
      provinces: withCurrent(states?.map((item) => item.state_name) ?? [], state),
      districts: withCurrent(
        districts.map((item) => item.name),
        district,
      ),
      townships: withCurrent(
        townships.map((item) => item.name),
        township,
      ),
    };
  }, [states, state, district, township]);
}

type TextPath<T extends FieldValues> = FieldPathByValue<T, string>;

/** Where one address block keeps its fields in the form (India has no township, street or map pin). */
export interface AddressFields<T extends FieldValues> {
  state: TextPath<T>;
  district: TextPath<T>;
  township?: TextPath<T>;
  neighborhood?: TextPath<T>;
  street?: TextPath<T>;
  /** "Name of Building, Floor, Office No., Apt. No., House No., etc." */
  building?: TextPath<T>;
  lat?: FieldPathByValue<T, number>;
  long?: FieldPathByValue<T, number>;
}

interface AddressCascadeOptions<T extends FieldValues> {
  form: Pick<UseFormReturn<T>, 'control' | 'getValues' | 'setValue'>;
  countryId: string;
  fields: AddressFields<T>;
  /** The step has been opened, so the province list may load. */
  enabled: boolean;
  /** The tax step's addresses also clear the neighbourhood when the province changes. */
  clearNeighborhood?: boolean;
}

/**
 * The option lists of one address block, plus the handlers that keep it
 * consistent: a new province clears the district (and township), a new
 * district clears the township, and a map pin replaces the whole block.
 */
export function useAddressCascade<T extends FieldValues>({ form, countryId, fields, enabled, clearNeighborhood }: AddressCascadeOptions<T>) {
  const { control, getValues, setValue } = form;
  const [state, district, township] = useWatch({ control, name: [fields.state, fields.district, fields.township ?? fields.district] }) as string[];
  const options = useAddressOptions(enabled ? countryId : '', state, district, fields.township ? township : '');

  const set = <N extends FieldPath<T>>(name: N | undefined, value: unknown, validate = false) =>
    name && setValue(name, value as PathValue<T, N>, validate ? { shouldValidate: true } : undefined);

  return {
    options,
    onStateChange: () => {
      set(fields.district, '');
      set(fields.township, '');
      if (clearNeighborhood) set(fields.neighborhood, '');
    },
    onDistrictChange: () => set(fields.township, ''),
    pin: {
      /** The map opened: returns the saved pin (null when none; missing coordinates are stored as 0). */
      start: () => {
        const lat = fields.lat ? Number(getValues(fields.lat)) : 0;
        const lng = fields.long ? Number(getValues(fields.long)) : 0;
        return lat && lng && Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : null;
      },
      /** Fills the block from a picked place (called on every pick, and on save); what the place lacks is emptied. */
      apply: (pin: PinnedAddress) => {
        set(fields.state, pin.state, true);
        set(fields.district, pin.district, true);
        set(fields.township, pin.township, true);
        set(fields.neighborhood, pin.neighborhood, true);
        set(fields.street, pin.street, true);
        set(fields.building, pin.building, true);
        set(fields.lat, pin.lat, true);
        set(fields.long, pin.lng, true);
      },
    },
  };
}
