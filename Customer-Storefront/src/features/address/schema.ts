import { z } from 'zod';
import { DEFAULT_DIAL_CODE } from '@/data/calling-codes';
import type { Address, AddressPayload } from './types';
import { defaultAvailability, neighbourhoodOf, normalizeAvailability, PANAMA_ID, phoneRule } from './utils';

export const REQUIRED_MESSAGE = 'This field is required';
export const PHONE_MESSAGE = 'Please enter a valid Phone Number';

const required = z.string().trim().min(1, REQUIRED_MESSAGE);

/** Same rules as Angular's AddAddressPopup form; Panama adds district/township/neighbourhood. */
export const addressFormSchema = z
  .object({
    full_name: required,
    calling_code: z.string().min(1),
    mobile: z.string(),
    address: required,
    // Angular: required, though its label has no asterisk.
    address_1: required,
    landmark: z.string(),
    country_id: required,
    state_id: required,
    /** City (India) or district name (Panama). */
    city: required,
    township: z.string(),
    neighbourhood: z.string(),
    zip_code: required.max(10, 'Zip code can be at most 10 characters'),
    availability: z.array(
      z.object({
        day: z.string(),
        opening_time: z.string(),
        closing_time: z.string(),
        status: z.boolean(),
      }),
    ),
  })
  .superRefine((values, ctx) => {
    const { min, max } = phoneRule(values.calling_code);
    if (!values.mobile) {
      ctx.addIssue({
        code: 'custom',
        path: ['mobile'],
        message: REQUIRED_MESSAGE,
      });
    } else if (!/^\d+$/.test(values.mobile) || values.mobile.length < min || values.mobile.length > max) {
      ctx.addIssue({
        code: 'custom',
        path: ['mobile'],
        message: PHONE_MESSAGE,
      });
    }
    if (values.country_id === PANAMA_ID) {
      if (!values.township.trim())
        ctx.addIssue({
          code: 'custom',
          path: ['township'],
          message: REQUIRED_MESSAGE,
        });
      if (!values.neighbourhood.trim()) {
        ctx.addIssue({
          code: 'custom',
          path: ['neighbourhood'],
          message: REQUIRED_MESSAGE,
        });
      }
    }
  });

export type AddressFormValues = z.infer<typeof addressFormSchema>;

export function addressFormDefaults(address: Address | null): AddressFormValues {
  if (!address) {
    return {
      full_name: '',
      calling_code: DEFAULT_DIAL_CODE,
      mobile: '',
      address: '',
      address_1: '',
      landmark: '',
      country_id: '',
      state_id: '',
      city: '',
      township: '',
      neighbourhood: '',
      zip_code: '',
      availability: defaultAvailability(),
    };
  }
  return {
    full_name: address.full_name ?? '',
    calling_code: address.calling_code || DEFAULT_DIAL_CODE,
    mobile: String(address.mobile ?? ''),
    address: address.address ?? '',
    address_1: address.address_1 ?? '',
    landmark: address.landmark ?? '',
    country_id: address.country_id != null ? String(address.country_id) : '',
    state_id: address.state_id != null ? String(address.state_id) : '',
    city: address.city ?? '',
    township: address.township ?? '',
    neighbourhood: neighbourhoodOf(address),
    zip_code: String(address.zip_code ?? ''),
    availability: normalizeAvailability(address),
  };
}

/** Request body exactly as Angular built it: `{ ...form.value, ...form.value.item[0] }`. */
export function toAddressPayload(values: AddressFormValues): AddressPayload {
  const panama = values.country_id === PANAMA_ID;
  const item = panama ? [{ township: values.township, neighbourhood: values.neighbourhood }] : [];
  return {
    country_id: values.country_id,
    full_name: values.full_name.trim(),
    address: values.address.trim(),
    address_1: values.address_1.trim(),
    landmark: values.landmark,
    city: values.city,
    state_id: Number(values.state_id) || values.state_id,
    zip_code: values.zip_code.trim(),
    mobile: values.mobile,
    calling_code: values.calling_code,
    availablity: values.availability.map(({ day, opening_time, closing_time, status }) => ({
      day,
      opening_time,
      closing_time,
      status,
    })),
    item,
    ...item[0],
  };
}
