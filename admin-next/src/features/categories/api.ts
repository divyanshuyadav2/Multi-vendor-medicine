import { http } from "@/core/auth";
import { legacyListFetcher } from "@/shared/list/legacyList";
import { uploadFile } from "@/shared/upload/uploadApi";
import type { Category, CategoryChoice, CategoryPayload } from "./types";

/** Query key shared by the list and the form, so saving refreshes the list. */
export const CATEGORIES_KEY = "categories";

const ENDPOINT = {
  list: "category/list",
  tree: "category/tree",
  parents: "category/list/parent",
  create: "category/create",
  update: (id: number) => `category/update/${id}`,
  remove: (id: number) => `category/delete/${id}`,
  status: "category/status/change",
  attributes: "product/attribute/list",
  upload: "upload/image",
} as const;

interface Envelope {
  status: boolean;
  message?: string;
}

export const fetchCategories = legacyListFetcher<Category>(ENDPOINT.list, { alphabet: true });

export async function fetchCategory(id: number, signal?: AbortSignal): Promise<Category | null> {
  const res = await http.get<{ records?: Category[] }>(ENDPOINT.list, {
    params: { category_id: id },
    signal,
  });
  return res.records?.[0] ?? null;
}

/** The categories directly under a parent; no parent means the top level (for the cascading picker). */
export async function fetchChildren(parentId: number | null, signal?: AbortSignal) {
  const res = await http.get<{ records?: CategoryChoice[] }>(
    parentId ? `${ENDPOINT.parents}/${parentId}` : ENDPOINT.parents,
    { signal },
  );
  return res.records ?? [];
}

/** Every attribute a category can offer. */
export async function fetchAttributeChoices(signal?: AbortSignal) {
  const res = await http.get<{ records?: { id: number; attribute_name: string }[] }>(
    ENDPOINT.attributes,
    { params: { is_limit: 0 }, signal },
  );
  return res.records ?? [];
}

export const saveCategory = ({ id, payload }: { id?: number; payload: CategoryPayload }) =>
  http.post<Envelope>(id ? ENDPOINT.update(id) : ENDPOINT.create, payload);

export const deleteCategory = (id: number) => http.delete<Envelope>(ENDPOINT.remove(id));

export const changeCategoryStatus = ({ id, status }: { id: number; status: boolean }) =>
  http.post<Envelope>(ENDPOINT.status, { id, status: status ? 1 : 0 });

/** Stores the picture and returns the three things the form keeps: name, folder and the address to show. */
export async function uploadCategoryImage(file: File) {
  const res = await uploadFile(ENDPOINT.upload, file);
  return {
    image_name: String(res.image_name ?? ""),
    dir_name: String(res.dir_name ?? ""),
    url: String(res.url ?? ""),
  };
}

/** One node of the category tree. */
export interface CategoryNode {
  id: number;
  parent_id: number;
  category_name: string;
  status: number;
  children: CategoryNode[];
}

export async function fetchCategoryTree(signal?: AbortSignal) {
  const res = await http.get<{ records?: CategoryNode[] }>(ENDPOINT.tree, { signal });
  return res.records ?? [];
}
