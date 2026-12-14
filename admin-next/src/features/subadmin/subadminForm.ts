import { z } from "zod";
import { INDIA_NAME } from "@/core/config/country";
import {
  emptyPerson,
  GENDERS,
  personDraftProblems,
  personRules,
  personFromRecord,
  personPayload,
  personShape,
  type PersonValues,
} from "@/features/people/personForm";
import type { Subadmin } from "./types";

export { GENDERS };

export const ID_TYPES = [
  { value: "passport", label: "Passport" },
  { value: "national id no", label: "National ID No." },
] as const;

export interface SubadminFormValues extends PersonValues {
  ID_type: string;
  ID_number: string;
  /** Always India, the only country Curemedz serves. */
  country: string;
  state: string;
  city: string;
  /** Not asked any more; still sent (empty) because the API takes the field. */
  township: string;
  /** Not asked any more; still sent (empty) because the API takes the field. */
  neighborhood: string;
  address_1: string;
  address_2: string;
}

export const emptySubadmin = (): SubadminFormValues => ({
  ...emptyPerson(),
  ID_type: "",
  ID_number: "",
  country: INDIA_NAME,
  state: "",
  city: "",
  township: "",
  neighborhood: "",
  address_1: "",
  address_2: "",
});

const text = z.string().trim();

/** The rules for a finished sub admin (a draft needs only a valid email, see `draftProblems`). */
export const subadminSchema = z
  .object({
    ...personShape,
    ID_type: text.min(1, "ID type is required"),
    ID_number: text.min(1, "ID number is required"),
    country: text.min(1, "Country is required"),
    state: text.min(1, "State is required"),
    city: text.min(1, "City is required"),
    township: text,
    neighborhood: text,
    address_1: text.min(1, "Address line 1 is required"),
    address_2: text.min(1, "Address line 2 is required"),
  })
  .superRefine(personRules);

export const draftProblems = (values: SubadminFormValues) => personDraftProblems(values);

/** What the create, draft and update calls take. */
export function buildSubadminPayload(v: SubadminFormValues, extra: { userId?: number } = {}) {
  return {
    ...(extra.userId ? { user_id: extra.userId } : {}),
    ...personPayload(v),
    ID_type: v.ID_type,
    ID_number: v.ID_number,
    country: v.country,
    state: v.state,
    city: v.city,
    township: v.township,
    neighborhood: v.neighborhood,
    address_1: v.address_1,
    address_2: v.address_2,
  };
}

const s = (value: string | null | undefined) => value ?? "";

/** The form's values for a sub admin that already exists. */
export function valuesFromSubadmin(m: Subadmin): SubadminFormValues {
  return {
    ...personFromRecord(m),
    ID_type: s(m.ID_type),
    ID_number: s(m.ID_number),
    country: INDIA_NAME,
    state: s(m.state),
    city: s(m.city),
    township: s(m.township),
    neighborhood: s(m.neighborhood),
    address_1: s(m.address_1),
    address_2: s(m.address_2),
  };
}
