import { http } from "@/core/auth";
import type {
  CategoryChoice,
  ComparisonRequest,
  ComparisonResult,
  CustomerChoice,
  Demographics,
  DistrictChoice,
  ProductChoice,
  Vendor,
} from "./types";

interface Envelope<T> {
  status: boolean;
  message?: string;
  records: T;
}

function read<T>(res: Envelope<T>, fallback: string): T {
  if (!res.status) throw new Error(res.message ?? fallback);
  return res.records;
}

export async function fetchComparison(body: ComparisonRequest): Promise<ComparisonResult> {
  const res = await http.post<Envelope<ComparisonResult>>("vendor/sales-comparison", body);
  return read(res, "The comparison could not be made.");
}

const list = async <T>(
  path: string,
  params: Record<string, string | undefined>,
  signal?: AbortSignal,
) => (await http.get<Envelope<T[]>>(path, { params, signal })).records ?? [];

export const fetchVendors = (signal?: AbortSignal) =>
  list<Vendor>("vendor/list-by-country", {}, signal);

/** The categories under a parent, or the top level when none is given. */
export const fetchCategories = (parentId: string, signal?: AbortSignal) =>
  list<CategoryChoice>("get-subcategories", { category_id: parentId || undefined }, signal);

export const fetchProducts = (vendorIds: string[], signal?: AbortSignal) =>
  list<ProductChoice>("vendor/products", { vendor_ids: vendorIds.join(",") || undefined }, signal);

export const fetchDistricts = (signal?: AbortSignal) =>
  list<DistrictChoice>("get-districts-by-country", {}, signal);

export const fetchTownships = (districtId: string, signal?: AbortSignal) =>
  list<DistrictChoice>("get-townships-by-district", { district_id: districtId }, signal);

export async function fetchCustomers(
  vendorIds: string[],
  signal?: AbortSignal,
): Promise<CustomerChoice[]> {
  const res = await http.post<Envelope<CustomerChoice[]>>(
    "admin/vendor/customers",
    { vendor_ids: vendorIds.map(Number) },
    { signal },
  );
  return res.records ?? [];
}

export async function fetchDemographics(signal?: AbortSignal): Promise<Demographics> {
  const res = await http.get<Envelope<Demographics>>("vendor/customer-age-gender", { signal });
  return read(res, "The filters could not be loaded.");
}
