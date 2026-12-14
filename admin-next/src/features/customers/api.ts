import { http } from "@/core/auth";
import { legacyListFetcher } from "@/shared/list/legacyList";
import type { buildCustomerPayload } from "./customerForm";
import type { Customer } from "./types";

/** Query key shared by the list and the form, so saving refreshes the list. */
export const CUSTOMERS_KEY = "customers";

interface Envelope {
  status: boolean;
  message?: string;
}

/** Saving may ask for a code: when the email was changed, the new address was sent one. */
interface SaveResponse extends Envelope {
  change_email?: boolean;
}

export const fetchCustomers = legacyListFetcher<Customer>("users", {
  alphabet: true,
  extra: { user_type: "user" },
});

export async function fetchCustomer(id: number, signal?: AbortSignal): Promise<Customer | null> {
  const res = await http.get<{ records?: Customer[] }>(`user/update/${id}`, { signal });
  return res.records?.[0] ?? null;
}

export const saveCustomer = ({
  id,
  payload,
}: {
  id: number;
  payload: ReturnType<typeof buildCustomerPayload>;
}) => http.post<SaveResponse>(`user/update/${id}`, payload);

/** Switch a customer on (1) or off (0): off ends their sign in at once. */
export const setCustomerStatus = ({ id, status }: { id: number; status: 0 | 1 }) =>
  http.post<Envelope>("user/status/update", { user_id: id, status });

export const deleteCustomer = (id: number) => http.delete<Envelope>(`user/delete/${id}`);

/** Confirms a changed email with the code sent to the new address. */
export const confirmCustomerEmail = ({
  id,
  email,
  otp,
}: {
  id: number;
  email: string;
  otp: string;
}) => http.post<Envelope>("user/verify/otp", { id, email, otp });

/** Sends a new code to the new address (the first one was lost or has expired). */
export const resendCustomerEmailCode = ({ id, email }: { id: number; email: string }) =>
  http.post<Envelope>("user/send/otp", { id, email });
