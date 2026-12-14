import { http } from "@/core/auth";
import type { Recurrence } from "@/features/promocode/types";
import { legacyListFetcher } from "@/shared/list/legacyList";
import type { buildRecurrencePayload } from "./recurrenceForm";

/** Query key of the Recurrence list (the promo forms keep their own list of the choices). */
export const RECURRENCE_LIST_KEY = "recurrence-list";

interface Envelope {
  status: boolean;
  message?: string;
}

export const fetchRecurrenceList = legacyListFetcher<Recurrence>("recurrences");

type Payload = ReturnType<typeof buildRecurrencePayload>;

/** Add (no id) or change a recurrence. */
export const saveRecurrence = ({ id, payload }: { id?: number; payload: Payload }) =>
  id
    ? http.put<Envelope>(`recurrences/${id}`, payload)
    : http.post<Envelope>("recurrences", payload);

export const deleteRecurrence = (id: number) => http.delete<Envelope>(`recurrences/${id}`);
