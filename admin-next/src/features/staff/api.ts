import { http } from "@/core/auth";
import { legacyListFetcher } from "@/shared/list/legacyList";
import type { StaffMember } from "./types";
import type { buildStaffPayload } from "./staffForm";

/** Query key shared by the list and the form, so saving refreshes the list. */
export const STAFF_KEY = "staff";

interface Envelope {
  status: boolean;
  message?: string;
  user_id?: number;
}

export const fetchStaffList = legacyListFetcher<StaffMember>("staff/list", { alphabet: true });

export async function fetchStaffMember(
  id: number,
  signal?: AbortSignal,
): Promise<StaffMember | null> {
  const res = await http.get<{ records?: StaffMember[] }>("staff/list", {
    params: { staff_id: id },
    signal,
  });
  return res.records?.[0] ?? null;
}

type Payload = ReturnType<typeof buildStaffPayload>;

/** Add (no id) or change (with the person's user id) a staff member. */
export const saveStaff = ({ id, payload }: { id?: number; payload: Payload }) =>
  http.post<Envelope>(id ? `staff/update/${id}` : "staff/create", payload);

/** "Save for later": needs only an email and leaves the person switched off. */
export const saveStaffDraft = (payload: Payload) =>
  http.post<Envelope>("staff/save-staff_member-in-draft", payload);

export const deleteStaff = (id: number) => http.delete<Envelope>(`staff/delete/${id}`);
