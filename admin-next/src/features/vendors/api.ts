import { http } from "@/core/auth";
import { legacyListFetcher } from "@/shared/list/legacyList";
import type { Vendor, VendorApplication, VendorComment, VendorStatus } from "./types";

export const VENDORS_KEY = "vendors";

export const fetchVendors = legacyListFetcher<Vendor>("admin/vendors", { alphabet: true });

interface Envelope {
  status: boolean;
  message?: string;
}

/** Approve (2), disapprove (3), set to pending (1) or inactive (0). Approval and refusal mail the vendor. */
export const setVendorStatus = ({ id, status }: { id: number; status: VendorStatus }) =>
  http.post<Envelope>("admin/vendor/updateStatus", { id, status });

/** Mails the vendor the waiting comments and a link to correct the application. */
export const requestMoreInfo = (id: number) =>
  http.post<Envelope>("admin/vendor/request-more-info", { id });

export async function fetchVendorComments(
  id: number,
  signal?: AbortSignal,
): Promise<VendorComment[]> {
  const res = await http.get<{ records?: VendorComment[] }>("admin/comments", {
    params: { user_id: id },
    signal,
  });
  return res.records ?? [];
}

export const APPLICATION_KEY = "vendor-application";

export async function fetchVendorApplication(id: number, signal?: AbortSignal) {
  const res = await http.get<VendorApplication & Envelope>(`admin/vendor-details/${id}`, {
    signal,
  });
  if (!res.status) throw new Error(res.message ?? "Vendor not found.");
  return res;
}

/** A new comment starts as "mail pending": the vendor sees it once more info is requested. */
export const addVendorComment = ({
  id,
  type,
  comment,
}: {
  id: number;
  type: string;
  comment: string;
}) => http.post<Envelope>("admin/comments", { user_id: id, type, comment, status: "0" });

export const setCommentStatus = ({ id, status }: { id: number; status: string }) =>
  http.post<Envelope>("admin/comments/update-status", { id, status });
