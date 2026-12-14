import { z } from "zod";
import type { PersonValues } from "@/features/people/personForm";
import { GENDERS, today } from "@/features/people/personForm";
import type { Customer } from "./types";

export { GENDERS };

/** What the customer edit form holds: the person (without a role) and the default address. */
export interface CustomerFormValues {
  image: PersonValues["image"];
  first_name: string;
  last_name: string;
  gender: string;
  dob: string;
  email: string;
  calling_code: string;
  mobile: string;
  active: boolean;
  address: string;
  address_1: string;
  landmark: string;
  neighborhood: string;
  city: string;
  township: string;
  state_id: string;
}

const text = z.string().trim();

/** The rules of the old form: a name, gender, birthday and a mobile of 8 to 12 digits. */
export const customerSchema = z.object({
  image: z.object({ image_name: z.string(), dir_name: z.string(), url: z.string() }).nullable(), // a customer may have no photo
  first_name: text.min(1, "First name is required"),
  last_name: text.min(1, "Last name is required"),
  gender: text.min(1, "Gender is required"),
  dob: text
    .min(1, "Date of birth is required")
    .refine((v) => v === "" || v < today(), "Date of birth must be before today"),
  email: text
    .min(1, "Email is required")
    .refine((v) => v === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "Enter a valid email address"),
  calling_code: text,
  mobile: text
    .min(1, "Phone number is required")
    .refine((v) => v === "" || /^\d{8,12}$/.test(v), "Phone number must be 8 to 12 digits"),
  active: z.boolean(),
  address: text,
  address_1: text,
  landmark: text,
  neighborhood: text,
  city: text,
  township: text,
  state_id: text,
});

/** What the update call takes. */
export function buildCustomerPayload(v: CustomerFormValues) {
  return {
    first_name: v.first_name,
    last_name: v.last_name,
    email: v.email,
    gender: v.gender,
    dob: v.dob,
    calling_code: v.calling_code,
    mobile: v.mobile,
    status: v.active ? 1 : 0,
    image_name: v.image?.image_name ?? "",
    dir_name: v.image?.dir_name ?? "",
    address: v.address,
    address_1: v.address_1,
    landmark: v.landmark,
    neighborhood: v.neighborhood,
    city: v.city,
    township: v.township,
    state_id: v.state_id ? Number(v.state_id) : undefined,
  };
}

const s = (value: string | number | null | undefined) =>
  value === null || value === undefined ? "" : String(value);

/** The form's values for a customer. */
export function valuesFromCustomer(
  c: Customer,
  countryId: number | null | undefined,
): CustomerFormValues {
  return {
    image: c.image_url
      ? { image_name: s(c.image_name), dir_name: s(c.dir_name), url: c.image_url }
      : null,
    first_name: s(c.first_name),
    last_name: s(c.last_name),
    gender: s(c.gender),
    dob: s(c.dob),
    email: c.email,
    calling_code: s(c.calling_code) || (countryId === 2 ? "+507" : "+91"),
    mobile: s(c.mobile),
    active: c.status === 1,
    address: s(c.address),
    address_1: s(c.address_1),
    landmark: s(c.landmark),
    neighborhood: s(c.neighborhood),
    city: s(c.city),
    township: s(c.township),
    state_id: s(c.state_id),
  };
}
