import type { StaffMember } from "@/features/staff/types";
import { http } from "@/core/auth";
import { uploadFile } from "@/shared/upload/uploadApi";
import type { StoreDocumentFile } from "../types";
import type { buildStorePayload } from "./storeForm";

export const STORE_FORM_KEY = "store-form";

type Payload = ReturnType<typeof buildStorePayload>;
interface Envelope {
  status: boolean;
  message?: string;
  store_id?: number;
}

/** A staff member as the store form lists them: the full record, so the table can show the picture and the phone. */
export type StaffChoice = StaffMember;

export interface Bank {
  id: number;
  bank_name: string;
}

export interface AccountType {
  id: number;
  bank_account_type: string;
}

/** Add (no id) or change (with id) a store: a full save publishes it. */
export const saveStore = ({ id, payload }: { id?: number; payload: Payload }) =>
  http.post<Envelope>(id ? `store/update/${id}` : "store/create", payload);

/** "Save for later": keeps whatever is filled in and does not publish. */
export const saveStoreDraft = (payload: Payload) =>
  http.post<Envelope>("store/add-in-draft", payload);

export async function fetchStaffChoices(signal?: AbortSignal): Promise<StaffChoice[]> {
  const res = await http.get<{ records?: StaffChoice[] }>("staff/list", {
    params: { is_limit: 0, status: 1 }, // only staff who are working
    signal,
  });
  return res.records ?? [];
}

export async function fetchBanks(countryId: number, signal?: AbortSignal): Promise<Bank[]> {
  const res = await http.get<{ records?: Bank[] }>("bank/list", {
    params: { country_id: countryId },
    signal,
  });
  return res.records ?? [];
}

export async function fetchAccountTypes(
  countryId: number,
  signal?: AbortSignal,
): Promise<AccountType[]> {
  const res = await http.get<{ records?: AccountType[] }>("account/type/list", {
    params: { country_id: countryId },
    signal,
  });
  return res.records ?? [];
}

/** Uploads one paper or picture of a store; the server checks what the file really is. */
export async function uploadStoreDocument(
  file: File,
  incrementId: string,
  kind: string,
): Promise<StoreDocumentFile> {
  const res = await uploadFile("store/upload-document", file, {
    increment_id: incrementId,
    document_type: kind,
  });
  return res.document as StoreDocumentFile;
}

export const deleteStoreDocument = (id: number) =>
  http.post<Envelope>("store/delete-document", { id });
