import { http } from "@/core/auth";
import { uploadImage } from "@/shared/upload/uploadApi";
import { toPayload, type InventoryLineData } from "./inventoryLogic";
import type {
  AttributeOption,
  CategoryChoice,
  ImportResult,
  ProductForEdit,
  ProductPayload,
} from "./types";

export const PRODUCT_FORM_KEY = "product-form";

const ENDPOINT = {
  edit: "product/edit",
  create: "product/create",
  draft: "product/save-in-draft",
  update: (id: number) => `product/update/${id}`,
  stores: "store/list",
  discounts: "discount/type/list",
  categorySearch: "get_category",
  categoryAttributes: "category/attributes",
  unlink: "product/attribute/unlink",
  upload: "upload/image",
} as const;

interface Envelope {
  status: boolean;
  message?: string;
}

export async function fetchProductForEdit(id: number, signal?: AbortSignal) {
  const res = await http.get<{ records?: ProductForEdit[] }>(ENDPOINT.edit, {
    params: { product_id: id },
    signal,
  });
  return res.records?.[0] ?? null;
}

export { fetchStoreChoices } from "@/features/stores/api";

export interface DiscountType {
  id: number;
  discount_type: string;
}

export async function fetchDiscountTypes(signal?: AbortSignal) {
  const res = await http.get<{ records?: DiscountType[] }>(ENDPOINT.discounts, { signal });
  return res.records ?? [];
}

export async function searchCategories(keyword: string, signal?: AbortSignal) {
  const res = await http.get<{ records?: CategoryChoice[] }>(ENDPOINT.categorySearch, {
    params: { type: "search", keyword },
    signal,
  });
  return res.records ?? [];
}

/** The attributes (with their values) offered for a category; for an existing product, only its own. */
export async function fetchCategoryAttributes(
  categoryId: number,
  productId?: number,
  signal?: AbortSignal,
) {
  const res = await http.post<{ status: boolean; message?: string; records?: AttributeOption[] }>(
    ENDPOINT.categoryAttributes,
    { category_id: categoryId, product_id: productId ?? null },
    { signal },
  );
  return res.records ?? [];
}

export const saveProduct = ({ id, payload }: { id?: number; payload: ProductPayload }) =>
  http.post<Envelope>(id ? ENDPOINT.update(id) : ENDPOINT.create, payload);

/** "Save for later": answers with the id of the draft, to send with the next save. */
export const saveProductDraft = (payload: ProductPayload) =>
  http.post<Envelope & { product_id?: number }>(ENDPOINT.draft, payload);

export const unlinkAttribute = (input: {
  attribute_id: number;
  product_id: number;
  category_id: number;
}) => http.post<Envelope>(ENDPOINT.unlink, input);

/** Stores the picture and returns what the form keeps for it. */
export const uploadProductImage = uploadImage;

// ------------------------------------------------------------------------------------------ inventory
export const INVENTORY_KEY = "product-inventory";

export interface InventoryOverview {
  product: { id: number; product_name: string; product_sku: string | null; price: string | null };
  combinations: InventoryLineData[];
}

export async function fetchInventory(productId: number, signal?: AbortSignal) {
  const res = await http.get<Envelope & Partial<InventoryOverview>>("product/inventory/list", {
    params: { product_id: productId },
    signal,
  });
  if (!res.status) throw new Error(res.message ?? "Inventory could not be loaded.");
  return res as InventoryOverview;
}

export const saveInventory = (input: {
  product_id: number;
  inventories: ReturnType<typeof toPayload>[];
}) => http.post<Envelope>("product/inventory/manage", input);

// ----------------------------------------------------------------------------------------- bulk upload
/**
 * Sends the file. Unlike other saves, a answer with `status: false` still carries the list of rejected lines,
 * so the answer is returned as it is and the page decides what to show.
 */
export async function importProducts(storeId: number, file: File) {
  const form = new FormData();
  form.append("store_id", String(storeId));
  form.append("excel", file);
  const res = await http.post<Partial<ImportResult> & Pick<ImportResult, "status" | "message">>(
    "import/product",
    form,
  );
  // A refusal ("select a store", "no products found") comes with just a message: fill in what the page reads.
  return {
    ...res,
    data: res.data ?? [],
    validation_errors: res.validation_errors ?? [],
    summary: res.summary ?? { total_processed: 0, total_errors: 0, total_duplicates: 0 },
  };
}

export async function fetchTemplateUrl(kind: "csv" | "excel") {
  const res = await http.post<Envelope & { data?: { download_url: string } }>(
    "product/bulk-upload/template",
    { type: kind },
  );
  if (!res.status || !res.data)
    throw new Error(res.message ?? "The sample file could not be made.");
  return res.data.download_url;
}

export const saveProductImages = (products: ProductImagesInput[]) =>
  http.post<Envelope>("update/product/images", { products });

export interface ProductImagesInput {
  id: number;
  images: { image_name: string; dir_name: string }[];
  attribute_images: { attribute_value_id: number; image_name: string; dir_name: string }[];
}
