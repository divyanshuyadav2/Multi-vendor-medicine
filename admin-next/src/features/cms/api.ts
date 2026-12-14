import { http } from "@/core/auth";
import type { CmsPage } from "./types";

export const CMS_KEY = "cms-pages";

interface Envelope {
  status: boolean;
  message?: string;
}

export async function fetchCmsPages(signal?: AbortSignal): Promise<CmsPage[]> {
  const res = await http.get<Envelope & { data?: CmsPage[] }>("cms", { signal });
  if (!res.status) throw new Error(res.message ?? "The pages could not be loaded.");
  return res.data ?? [];
}

export const createCmsPage = (body: { page: string; title: string; content: string }) =>
  http.post<Envelope>("cms/create", body);

export const updateCmsPage = ({
  id,
  title,
  content,
}: {
  id: number;
  title: string;
  content: string;
}) => http.post<Envelope>(`cms/update/${id}`, { title, content });

/** Publish (true) or hide (false) a page on the storefront. */
export const setCmsPageActive = ({ id, active }: { id: number; active: boolean }) =>
  http.post<Envelope>(`cms/activate/${id}`, { is_active: active ? "1" : "0" });

export const deleteCmsPage = (id: number) => http.delete<Envelope>(`cms/destroy/${id}`);
