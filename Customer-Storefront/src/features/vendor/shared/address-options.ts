'use client';

import { useMemo } from 'react';
import { useWatch, type FieldPathByValue, type FieldValues, type PathValue, type UseFormReturn } from 'react-hook-form';
import { useStates } from '@/features/address/hooks';
import { withCurrent } from '@/features/address/utils';

/** State -> district option names for one country (the forms store names, not ids). */
function useAddressOptions(countryId: string, state: string, district: string) {
  const { data: states } = useStates(countryId);
  return useMemo(() => {
    const districts = states?.find((item) => item.state_name === state)?.districts ?? [];
    return {
      provinces: withCurrent(states?.map((item) => item.state_name) ?? [], state),
      districts: withCurrent(
        districts.map((item) => item.name),
        district,
      ),
    };
  }, [states, state, district]);
}

type TextPath<T extends FieldValues> = FieldPathByValue<T, string>;

/** Where one address block keeps its State and District / City fields in the form. */
export interface AddressFields<T extends FieldValues> {
  state: TextPath<T>;
  district: TextPath<T>;
}

interface AddressCascadeOptions<T extends FieldValues> {
  form: Pick<UseFormReturn<T>, 'control' | 'setValue'>;
  countryId: string;
  fields: AddressFields<T>;
  /** The step has been opened, so the state list may load. */
  enabled: boolean;
}

/** The option lists of one address block; a new state clears the district. */
export function useAddressCascade<T extends FieldValues>({ form, countryId, fields, enabled }: AddressCascadeOptions<T>) {
  const { control, setValue } = form;
  const [state, district] = useWatch({ control, name: [fields.state, fields.district] }) as string[];
  const options = useAddressOptions(enabled ? countryId : '', state, district);

  return {
    options,
    onStateChange: () => setValue(fields.district, '' as PathValue<T, typeof fields.district>),
  };
}
