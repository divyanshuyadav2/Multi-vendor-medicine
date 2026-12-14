import { http } from "@/core/auth";
import { legacyListFetcher } from "@/shared/list/legacyList";
import type { MailPlaceholder, MailTemplate, Recipient } from "./types";

export const TEMPLATES_KEY = "mail-templates";

interface Envelope {
  status: boolean;
  message?: string;
}

export const fetchTemplates = legacyListFetcher<MailTemplate>("mail-templates", {
  alphabet: true,
  recordsKey: "data",
});

async function read<T>(path: string, signal?: AbortSignal): Promise<T[]> {
  const res = await http.get<Envelope & { data?: T[] }>(path, { signal });
  if (!res.status) throw new Error(res.message ?? "Could not load the list.");
  return res.data ?? [];
}

export const fetchAllTemplates = (signal?: AbortSignal) =>
  read<MailTemplate>("mail-templates/all", signal);
export const fetchPlaceholders = (signal?: AbortSignal) =>
  read<MailPlaceholder>("mail-placeholders", signal);
export const fetchRecipients = (signal?: AbortSignal) => read<Recipient>("users-dropdown", signal);

export interface TemplateInput {
  title: string;
  subject: string;
  body: string;
  footer: string;
}

export const saveTemplate = ({ id, ...body }: TemplateInput & { id?: number }) =>
  id === undefined
    ? http.post<Envelope>("mail-templates", body)
    : http.put<Envelope>(`mail-templates/${id}`, body);

export const deleteTemplate = (id: number) => http.delete<Envelope>(`mail-templates/${id}`);

export interface CustomMailInput {
  subject: string;
  body: string;
  footer: string;
  /** Send to every person the list offers. */
  broadcast: boolean;
  /** The chosen people (ignored when `broadcast`). */
  userIds: number[];
}

export const sendCustomMail = ({ userIds, broadcast, ...mail }: CustomMailInput) =>
  http.post<Envelope & { sent?: number; failed?: number }>("send-custom-mail", {
    ...mail,
    broadcast,
    ...(broadcast ? {} : { user_ids: userIds.join(",") }),
  });
