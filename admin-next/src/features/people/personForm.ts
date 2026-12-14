import { z } from "zod";
import type { StoredImage } from "@/shared/upload/uploadApi";

export const GENDERS = [
  { value: "male", label: "Male" },
  { value: "female", label: "Female" },
  { value: "Non - binary / third gender", label: "Non - binary / third gender" },
  { value: "other", label: "Other" },
  { value: "prefer not to say", label: "Prefer not to say" },
] as const;

/** What staff members and sub admins share: a person with a photo, a name, a role and a way to reach them. */
export interface PersonValues {
  image: StoredImage | null;
  first_name: string;
  last_name: string;
  gender: string;
  dob: string;
  employee_position_name: string;
  /** The role's id, as text (it comes from a select). */
  role: string;
  active: boolean;
  email: string;
  calling_code: string;
  mobile: string;
}

export const emptyPerson = (countryId: number | null | undefined): PersonValues => ({
  image: null,
  first_name: "",
  last_name: "",
  gender: "",
  dob: "",
  employee_position_name: "",
  role: "",
  active: true,
  email: "",
  calling_code: countryId === 2 ? "+507" : "+91",
  mobile: "",
});

export const today = () => new Date().toISOString().slice(0, 10);
const text = z.string().trim();

/** The newest birthday a person may have: they must be at least 18 years old. */
export function latestBirthday(now: Date = new Date()): string {
  const d = new Date(Date.UTC(now.getFullYear() - 18, now.getMonth(), now.getDate()));
  return d.toISOString().slice(0, 10);
}
export const ADULT_MESSAGE = "The person must be at least 18 years old";

/** How many digits a phone number has, by the calling code picked beside it: India's have exactly 10, Panama's 7 or 8. */
const PHONE_DIGITS: Record<string, { min: number; max: number; country: string }> = {
  "+91": { min: 10, max: 10, country: "India" },
  "+507": { min: 7, max: 8, country: "Panama" },
};
export const phoneMaxDigits = (callingCode: string) => PHONE_DIGITS[callingCode]?.max ?? 15;
/** What is wrong with a phone number, or null (a country with no rule here is left alone). */
export function phoneProblem(callingCode: string, mobile: string): string | null {
  const rule = PHONE_DIGITS[callingCode];
  if (!rule || !mobile) return null;
  const digits = mobile.replace(/\D/g, "").length;
  if (digits >= rule.min && digits <= rule.max) return null;
  const count = rule.min === rule.max ? `${rule.min} digits` : `${rule.min} to ${rule.max} digits`;
  return `A phone number in ${rule.country} has ${count}`;
}
/** The rule that needs two fields at once, for a form's schema (`.superRefine(personRules)`). */
export function personRules(v: { calling_code: string; mobile: string }, ctx: z.RefinementCtx) {
  const message = phoneProblem(v.calling_code, v.mobile);
  if (message) ctx.addIssue({ code: "custom", path: ["mobile"], message });
}

/** The rules the two forms share. A form adds its own fields to this shape. */
export const personShape = {
  image: z
    .object({ image_name: z.string(), dir_name: z.string(), url: z.string() })
    .nullable()
    .refine((v) => v !== null, "Please upload a photo"),
  first_name: text.min(1, "First name is required"),
  last_name: text.min(1, "Last name is required"),
  gender: text.min(1, "Gender is required"),
  dob: text
    .min(1, "Date of birth is required")
    .refine((v) => v === "" || v < today(), "Date of birth must be before today")
    .refine((v) => v === "" || v >= today() || v <= latestBirthday(), ADULT_MESSAGE),
  employee_position_name: text.min(1, "Employee position is required"),
  role: text.min(1, "Role is required"),
  active: z.boolean(),
  email: text
    .min(1, "Email is required")
    .refine((v) => v === "" || z.email().safeParse(v).success, "Enter a valid email address"),
  calling_code: text,
  mobile: text.min(1, "Phone number is required"),
};

/** What is wrong with a draft: an email is needed, and what is filled in must be valid. */
export function personDraftProblems(values: PersonValues) {
  const problems: { field: keyof PersonValues; message: string }[] = [];
  const email = values.email.trim();
  if (!email) problems.push({ field: "email", message: "Email is required" });
  else if (!z.email().safeParse(email).success)
    problems.push({ field: "email", message: "Enter a valid email address" });
  if (values.dob && values.dob >= today())
    problems.push({ field: "dob", message: "Date of birth must be before today" });
  else if (values.dob && values.dob > latestBirthday())
    problems.push({ field: "dob", message: ADULT_MESSAGE });
  const phone = phoneProblem(values.calling_code, values.mobile.trim());
  if (phone) problems.push({ field: "mobile", message: phone });
  return problems;
}

/** The person's part of what the create, draft and update calls take. */
export function personPayload(v: PersonValues) {
  return {
    first_name: v.first_name,
    last_name: v.last_name,
    email: v.email,
    image_name: v.image?.image_name ?? "",
    dir_name: v.image?.dir_name ?? "",
    calling_code: v.calling_code,
    mobile: v.mobile,
    employee_position: v.role,
    employee_position_name: v.employee_position_name,
    dob: v.dob,
    gender: v.gender,
    status: v.active ? 1 : 0,
  };
}

interface PersonRecord {
  email: string;
  first_name: string | null;
  last_name: string | null;
  image_name: string | null;
  dir_name: string | null;
  image_url: string | null;
  calling_code: string | null;
  mobile: string | null;
  employee_position: number | null;
  employee_position_name: string;
  dob: string | null;
  gender: string | null;
  status: 0 | 1;
}

/** The person's part of the form, from a record the server gave. */
export function personFromRecord(
  m: PersonRecord,
  countryId: number | null | undefined,
): PersonValues {
  const blank = emptyPerson(countryId);
  return {
    image: m.image_url
      ? { image_name: m.image_name ?? "", dir_name: m.dir_name ?? "", url: m.image_url }
      : null,
    first_name: m.first_name ?? "",
    last_name: m.last_name ?? "",
    gender: m.gender ?? "",
    dob: m.dob ?? "",
    employee_position_name: m.employee_position_name,
    role: m.employee_position ? String(m.employee_position) : "",
    active: m.status === 1,
    email: m.email,
    calling_code: m.calling_code || blank.calling_code,
    mobile: m.mobile ?? "",
  };
}
