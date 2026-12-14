import { http } from "@/core/auth";
import { legacyListFetcher } from "@/shared/list/legacyList";
import type { buildSubadminPayload } from "./subadminForm";
import type { Subadmin } from "./types";

/** Query key shared by the list and the form, so saving refreshes the list. */
export const SUBADMIN_KEY = "subadmin";

interface Envelope {
  status: boolean;
  message?: string;
  user_id?: number;
}

export const fetchSubadmins = legacyListFetcher<Subadmin>("subadmin/list", { alphabet: true });

export async function fetchSubadmin(id: number, signal?: AbortSignal): Promise<Subadmin | null> {
  const res = await http.get<{ records?: Subadmin[] }>("subadmin/list", { params: { id }, signal });
  return res.records?.[0] ?? null;
}

type Payload = ReturnType<typeof buildSubadminPayload>;

/** Add (no id) or change (with the person's user id) a sub admin. */
export const saveSubadmin = ({ id, payload }: { id?: number; payload: Payload }) =>
  http.post<Envelope>(id ? `update_subadmin/${id}` : "subadmin/create", payload);

/** "Save for later": needs only an email. */
export const saveSubadminDraft = (payload: Payload) =>
  http.post<Envelope>("subadmin/add-in-draft", payload);

export const deleteSubadmin = (id: number) => http.delete<Envelope>(`subadmin/delete/${id}`);
