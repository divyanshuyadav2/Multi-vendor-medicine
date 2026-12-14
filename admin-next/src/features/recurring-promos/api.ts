import { http } from "@/core/auth";
import { legacyListFetcher } from "@/shared/list/legacyList";
import type { buildRecurringPayload } from "./recurringForm";
import type { RecurringPromo } from "./types";

/** Query key shared by the list and the form, so saving refreshes the list. */
export const RECURRING_KEY = "recurring-promos";

interface Envelope {
  status: boolean;
  message?: string;
}

export const fetchRecurringPromos = legacyListFetcher<RecurringPromo>("recurring-promos");

export async function fetchRecurringPromo(
  id: number,
  signal?: AbortSignal,
): Promise<RecurringPromo | null> {
  const res = await http.get<Envelope & { data?: RecurringPromo }>(`recurring-promos/${id}`, {
    signal,
  });
  return res.status ? (res.data ?? null) : null;
}

type Payload = ReturnType<typeof buildRecurringPayload>;

/** Add (no id) or change a recurring promo. */
export const saveRecurringPromo = ({ id, payload }: { id?: number; payload: Payload }) =>
  id
    ? http.put<Envelope>(`recurring-promos/${id}`, payload)
    : http.post<Envelope>("recurring-promos", payload);

export const deleteRecurringPromo = (id: number) => http.delete<Envelope>(`recurring-promos/${id}`);
