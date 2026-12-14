import { z } from "zod";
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
  /** India's and Panama's forms are the same except for the country that is filled in. */
  country: string;
  state: string;
  city: string;
  township: string;
  neighborhood: string;
  address_1: string;
  address_2: string;
}

export const emptySubadmin = (countryId: number): SubadminFormValues => ({
  ...emptyPerson(countryId),
  ID_type: "",
  ID_number: "",
  country: countryId === 2 ? "Panama" : "India",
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
  .superRefine((v, ctx) => {
    personRules(v, ctx);
    // Panama's old form also asked for a township and a neighborhood
    if (v.country === "Panama") {
      if (!v.township)
        ctx.addIssue({ code: "custom", path: ["township"], message: "Township is required" });
      if (!v.neighborhood)
        ctx.addIssue({
          code: "custom",
          path: ["neighborhood"],
          message: "Neighborhood is required",
        });
    }
  });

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
export function valuesFromSubadmin(m: Subadmin, countryId: number): SubadminFormValues {
  const blank = emptySubadmin(countryId);
  return {
    ...personFromRecord(m, countryId),
    ID_type: s(m.ID_type),
    ID_number: s(m.ID_number),
    country: s(m.country) || blank.country,
    state: s(m.state),
    city: s(m.city),
    township: s(m.township),
    neighborhood: s(m.neighborhood),
    address_1: s(m.address_1),
    address_2: s(m.address_2),
  };
}
