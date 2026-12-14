import { z } from "zod";
import {
  emptyPerson,
  personRules,
  GENDERS,
  personDraftProblems,
  personFromRecord,
  personPayload,
  personShape,
  type PersonValues,
} from "@/features/people/personForm";
import type { StaffMember } from "./types";

export { GENDERS };

export interface StaffFormValues extends PersonValues {
  store_ids: number[];
}

export const emptyStaff = (): StaffFormValues => ({
  ...emptyPerson(),
  store_ids: [],
});
export const EMPTY_STAFF = emptyStaff();

/** The rules for a finished staff member (a draft needs only a valid email, see `draftProblems`). */
export const staffSchema = z
  .object({ ...personShape, store_ids: z.array(z.number()) })
  .superRefine(personRules);

export const draftProblems = (values: StaffFormValues) => personDraftProblems(values);

/** What the create, draft and update calls take. */
export function buildStaffPayload(v: StaffFormValues, extra: { userId?: number } = {}) {
  return {
    ...(extra.userId ? { user_id: extra.userId } : {}),
    ...personPayload(v),
    store_id: v.store_ids,
  };
}

/** The form's values for a staff member that already exists. */
export function valuesFromStaff(m: StaffMember): StaffFormValues {
  return { ...personFromRecord(m), store_ids: m.store_id };
}
