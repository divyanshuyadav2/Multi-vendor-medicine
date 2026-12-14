import { z } from "zod";
import { INDIA_CALLING_CODE } from "@/core/config/country";
import type { StoredImage } from "@/shared/upload/uploadApi";
import type { StoreDetail, StoreDocumentFile } from "../types";

export const DAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;

export interface OpeningHour {
  day: string;
  status: "open" | "close";
  from: string;
  to: string;
}

/** Every day open from 10:00 to 22:00, as the old form started. */
export const defaultHours = (): OpeningHour[] =>
  DAYS.map((day) => ({ day, status: "open", from: "10:00", to: "22:00" }));

export interface StoreFormValues {
  increment_id: string;
  store_name: string;
  ruc: string;
  store_reg_id: string;
  email: string;
  website: string;
  calling_code: string;
  mobile: string;
  state_id: string;
  city: string;
  address_1: string;
  address_2: string;
  latitude: string;
  longitude: string;
  open_hours: OpeningHour[];
  images: StoredImage[];
  /** The store's identity paper: which it is (Aadhar or Voter card), and the file in `documents.identity`. */
  identity_type: string;
  documents: { identity: StoreDocumentFile[] };
  staff_ids: number[];
  bank_state_id: string;
  bank_name: string;
  account_holder_name: string;
  account_number: string;
  account_type: string;
  aba_number: string;
  bank_address_1: string;
  bank_address_2: string;
  bank_city: string;
}

/** A new store: an 8 digit number ties the uploads to it before it exists (the old form made one the same way). */
export function emptyStore(incrementId: string): StoreFormValues {
  return {
    increment_id: incrementId,
    store_name: "",
    ruc: "",
    store_reg_id: "",
    identity_type: "",
    email: "",
    website: "",
    calling_code: INDIA_CALLING_CODE,
    mobile: "",
    state_id: "",
    city: "",
    address_1: "",
    address_2: "",
    latitude: "",
    longitude: "",
    open_hours: defaultHours(),
    images: [],
    documents: { identity: [] },
    staff_ids: [],
    bank_state_id: "",
    bank_name: "",
    account_holder_name: "",
    account_number: "",
    account_type: "",
    aba_number: "",
    bank_address_1: "",
    bank_address_2: "",
    bank_city: "",
  };
}

export const newIncrementId = () => String(Math.floor(10_000_000 + Math.random() * 90_000_000));

// ------------------------------------------------------------------------------------------ checking
/** What a store needs before it goes live (the same rules the server applies). */
const REQUIRED: [keyof StoreFormValues, string][] = [
  ["store_name", "Store name"],
  ["identity_type", "Document type"],
  ["website", "Website url"],
  ["ruc", "GSTIN"],
  ["store_reg_id", "Store registration id"],
  ["email", "Email"],
  ["mobile", "Phone number"],
  ["state_id", "State"],
  ["address_1", "Address line 1"],
  ["address_2", "Address line 2"],
  ["city", "City"],
  ["bank_name", "Bank"],
  ["account_holder_name", "Account holder name"],
  ["account_number", "Account number"],
  ["account_type", "Account type"],
  ["bank_state_id", "Bank state"],
  ["bank_address_1", "Bank address line 1"],
  ["bank_city", "Bank city"],
];
/** How many digits a store's (Indian) phone number has: exactly 10. */
export const PHONE_LIMITS = { min: 10, max: 10 } as const;
const WEBSITE = /^(https?:\/\/)?([\w-]+\.)+[\w-]{2,}(\/\S*)?$/i;

const text = z.string().trim();
const base = z.object({
  increment_id: text,
  store_name: text,
  ruc: text,
  store_reg_id: text,
  identity_type: text,
  website: text.refine((v) => v === "" || WEBSITE.test(v), "Enter a valid website address"),
  calling_code: text,
  mobile: text,
  email: text.refine(
    (v) => v === "" || z.email().safeParse(v).success,
    "Enter a valid email address",
  ),
  state_id: text,
  city: text,
  address_1: text,
  address_2: text,
  latitude: text.refine((v) => v === "" || Number.isFinite(Number(v)), "Must be a number"),
  longitude: text.refine((v) => v === "" || Number.isFinite(Number(v)), "Must be a number"),
  open_hours: z.array(
    z.object({
      day: z.string(),
      status: z.enum(["open", "close"]),
      from: z.string(),
      to: z.string(),
    }),
  ),
  images: z.array(z.object({ image_name: z.string(), dir_name: z.string(), url: z.string() })),
  documents: z.object({ identity: z.array(z.any()) }),
  staff_ids: z.array(z.number()),
  bank_state_id: text,
  bank_name: text,
  account_holder_name: text,
  account_number: text,
  account_type: text,
  aba_number: text,
  bank_address_1: text,
  bank_address_2: text,
  bank_city: text,
});

/**
 * The rules for a store. A finished store needs every required field; a draft (`draft: true`) needs none, but what is
 * filled in must still be valid. Opening hours must close after they open.
 */
export function storeSchema(draft = false) {
  return base.superRefine((v, ctx) => {
    if (!draft) {
      for (const [field, label] of REQUIRED) {
        if (!String(v[field as keyof typeof v] ?? "").trim())
          ctx.addIssue({ code: "custom", path: [field], message: `${label} is required` });
      }
    }
    const digits = v.mobile.replace(/\D/g, "").length;
    const { min, max } = PHONE_LIMITS;
    const phone = (message: string) => ctx.addIssue({ code: "custom", path: ["mobile"], message });
    if (digits > max) {
      phone(
        min === max
          ? `Phone number must have ${max} digits`
          : `Phone number must have at most ${max} digits`,
      );
    } else if (!draft && digits > 0 && digits < min) {
      phone(
        min === max
          ? `Phone number must have ${min} digits`
          : `Phone number must have at least ${min} digits`,
      );
    }
    v.open_hours.forEach((h, i) => {
      if (h.status === "open" && h.from && h.to && h.to <= h.from)
        ctx.addIssue({
          code: "custom",
          path: ["open_hours", i, "to"],
          message: `${h.day} must close after it opens`,
        });
    });
  });
}

/** What is wrong with a draft: the field and the message, nothing when it can be saved. */
export function draftProblems(values: StoreFormValues) {
  const result = storeSchema(true).safeParse(values);
  return result.success
    ? []
    : result.error.issues.map((i) => ({ field: i.path.join("."), message: i.message }));
}

/** Step 1 and step 3 fields, so "Next" only checks the step on screen. */
export const DETAILS_FIELDS = [
  "store_name",
  "identity_type",
  "store_reg_id",
  "ruc",
  "email",
  "website",
  "mobile",
  "state_id",
  "city",
  "address_1",
  "address_2",
  "latitude",
  "longitude",
  "open_hours",
] as const satisfies readonly (keyof StoreFormValues)[];
export const BANK_FIELDS = [
  "bank_name",
  "bank_state_id",
  "account_holder_name",
  "account_number",
  "account_type",
  "aba_number",
  "bank_address_1",
  "bank_address_2",
  "bank_city",
] as const satisfies readonly (keyof StoreFormValues)[];

/** The paper a store must upload before it is published: its identity paper. */
export function missingDocuments(v: StoreFormValues): string[] {
  return v.documents.identity.length === 0 ? ["Store Document"] : [];
}

// ------------------------------------------------------------------------------------------ to and from the server
const num = (v: string) => (v.trim() === "" ? undefined : Number(v));

/** What the create, draft and update calls take. Empty numbers are left out; staff and pictures are always sent. */
export function buildStorePayload(v: StoreFormValues, extra: { storeId?: number } = {}) {
  return {
    ...(extra.storeId ? { store_id: extra.storeId } : {}),
    increment_id: v.increment_id,
    store_name: v.store_name,
    ruc: v.ruc,
    store_reg_id: v.store_reg_id,
    email: v.email,
    website: v.website,
    calling_code: v.calling_code,
    mobile: v.mobile,
    latitude: v.latitude,
    longitude: v.longitude,
    state_id: num(v.state_id),
    address_1: v.address_1,
    address_2: v.address_2,
    city: v.city,
    open_hours: v.open_hours.map(({ day, status, from, to }) =>
      status === "open" ? { day, status, from, to } : { day, status },
    ),
    image_name: v.images.map(({ image_name, dir_name }) => ({ image_name, dir_name })),
    staff_id: v.staff_ids,
    bank_state_id: num(v.bank_state_id),
    bank_name: v.bank_name,
    account_holder_name: v.account_holder_name,
    account_number: v.account_number,
    account_type: v.account_type,
    aba_number: v.aba_number,
    bank_address_1: v.bank_address_1,
    bank_address_2: v.bank_address_2,
    bank_city: v.bank_city,
  };
}

const s = (value: string | number | null | undefined) =>
  value === null || value === undefined ? "" : String(value);

/** "Aadhar" or "Voter card", whatever spelling an old row has ("Aadhar card", "adhar", "Voter Id"...). */
export const identityType = (docType: string | null | undefined) =>
  !docType ? "" : docType.toLowerCase().includes("voter") ? "Voter card" : "Aadhar";

/** The form's values for a store that already exists. */
export function valuesFromDetail(d: StoreDetail): StoreFormValues {
  const blank = emptyStore(s(d.increment_id));
  const docs = { identity: (d.documents.identity ?? []).slice(0, 1) };
  const hours = d.open_hours.length
    ? DAYS.map((day) => {
        const found = d.open_hours.find((h) => h.day === day);
        return found
          ? {
              day,
              status: found.status === "open" ? ("open" as const) : ("close" as const),
              from: found.from ?? "10:00",
              to: found.to ?? "22:00",
            }
          : { day, status: "close" as const, from: "10:00", to: "22:00" };
      })
    : blank.open_hours;
  const a = d.address;
  const b = d.bank_details;
  return {
    ...blank,
    store_name: s(d.store_name),
    ruc: s(d.ruc),
    store_reg_id: s(d.store_reg_id),
    identity_type: identityType(docs.identity[0]?.doc_type),
    email: s(d.email),
    website: s(d.website),
    calling_code: d.calling_code || blank.calling_code,
    mobile: s(d.mobile),
    state_id: s(a.state_id),
    city: s(a.city),
    address_1: s(a.address_1),
    address_2: s(a.address_2),
    latitude: s(a.latitude),
    longitude: s(a.longitude),
    open_hours: hours,
    images: d.images
      .filter((i) => i.url)
      .map((i) => ({ image_name: s(i.image_name), dir_name: s(i.dir_name), url: s(i.url) })),
    documents: docs,
    staff_ids: d.staff.map((m) => m.id),
    bank_state_id: s(b.state_id),
    bank_name: s(b.bank_name),
    account_holder_name: s(b.account_holder_name),
    account_number: s(b.account_number),
    account_type: s(b.account_type),
    aba_number: s(b.aba_number),
    bank_address_1: s(b.address_1),
    bank_address_2: s(b.address_2),
    bank_city: s(b.city),
  };
}
