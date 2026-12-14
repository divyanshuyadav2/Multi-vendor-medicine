import { http } from "@/core/auth";

export interface DivisionItem {
  id: number;
  name: string;
  slug: string;
  description: string;
  status: boolean;
}

export interface SaltItem {
  id: number;
  name: string;
  slug: string;
  description: string;
  status: boolean;
}

export interface PackingItem {
  id: number;
  name: string;
  unit_type: string;
  pack_size: string;
  sort_order: number;
  status: boolean;
}

interface RecordsEnvelope<T> {
  records?: T[];
  data?: T[];
}

export async function fetchDivisions(signal?: AbortSignal): Promise<DivisionItem[]> {
  const res = await http.get<RecordsEnvelope<DivisionItem>>("division/list?is_limit=0", { signal });
  return res.records ?? res.data ?? [];
}

export async function saveDivision(
  payload: { name: string; description?: string; status?: boolean },
  id?: number,
): Promise<void> {
  if (id) {
    await http.post(`division/update/${id}`, payload);
  } else {
    await http.post("division/create", payload);
  }
}

export async function deleteDivision(id: number): Promise<void> {
  await http.delete(`division/delete/${id}`);
}

export async function fetchSalts(signal?: AbortSignal): Promise<SaltItem[]> {
  const res = await http.get<RecordsEnvelope<SaltItem>>("salt/list?is_limit=0", { signal });
  return res.records ?? res.data ?? [];
}

export async function saveSalt(
  payload: { name: string; description?: string; status?: boolean },
  id?: number,
): Promise<void> {
  if (id) {
    await http.post(`salt/update/${id}`, payload);
  } else {
    await http.post("salt/create", payload);
  }
}

export async function deleteSalt(id: number): Promise<void> {
  await http.delete(`salt/delete/${id}`);
}

export async function fetchPackings(signal?: AbortSignal): Promise<PackingItem[]> {
  const res = await http.get<RecordsEnvelope<PackingItem>>("packing/list?is_limit=0", { signal });
  return res.records ?? res.data ?? [];
}

export async function savePacking(
  payload: { name: string; unit_type?: string; pack_size?: string; sort_order?: number; status?: boolean },
  id?: number,
): Promise<void> {
  if (id) {
    await http.post(`packing/update/${id}`, payload);
  } else {
    await http.post("packing/create", payload);
  }
}

export async function deletePacking(id: number): Promise<void> {
  await http.delete(`packing/delete/${id}`);
}
