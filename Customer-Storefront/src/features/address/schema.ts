import { z } from 'zod';
import { DEFAULT_DIAL_CODE } from '@/data/calling-codes';
import type { Address, AddressPayload } from './types';
import { defaultAvailability, INDIA_ID, normalizeAvailability, phoneRule } from './utils';

export const REQUIRED_MESSAGE = 'This field is required';
export const PHONE_MESSAGE = 'Please enter a valid Phone Number';
export const PIN_CODE_MESSAGE = 'Please enter a valid 6-digit PIN code';

const required = z.string().trim().min(1, REQUIRED_MESSAGE);

/** Same rules as Angular's AddAddressPopup form, for an Indian address (State, District / City, PIN code). */
export const addressFormSchema = z
  .object({
    full_name: required,
    calling_code: z.string().min(1),
    mobile: z.string(),
    address: required,
    // Angular: required, though its label has no asterisk.
    address_1: required,
    landmark: z.string(),
    /** Always India. */
    country_id: required,
    state_id: required,
    /** District or city name. */
    city: required,
    /** PIN code. */
    zip_code: required.regex(/^\d{6}$/, PIN_CODE_MESSAGE),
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
      country_id: INDIA_ID,
      state_id: '',
      city: '',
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
    country_id: INDIA_ID,
    state_id: address.state_id != null ? String(address.state_id) : '',
    city: address.city ?? '',
    zip_code: String(address.zip_code ?? ''),
    availability: normalizeAvailability(address),
  };
}

/** Request body as Angular built it for an Indian address (`item` stays empty). */
export function toAddressPayload(values: AddressFormValues): AddressPayload {
  return {
    country_id: INDIA_ID,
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
    item: [],
  };
}
