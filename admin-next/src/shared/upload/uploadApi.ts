import { unwrapEnvelope } from "@/core/api";
import { http } from "@/core/auth";

export interface UploadResponse {
  status: boolean;
  message?: string;
  url?: string;
  [key: string]: unknown;
}

/**
 * Sends one file (and any extra form fields) to a backend upload endpoint as multipart form data.
 * Replaces the browser-to-S3 uploads: the browser never holds storage credentials.
 *
 *   uploadFile("store/upload-document", file, { increment_id: id, document_type: "store_image" })
 */
export async function uploadFile(
  endpoint: string,
  file: File,
  fields: Record<string, string> = {},
  fileField = "document",
): Promise<UploadResponse> {
  const form = new FormData();
  for (const [key, value] of Object.entries(fields)) form.append(key, value);
  form.append(fileField, file);
  return unwrapEnvelope(await http.post<UploadResponse>(endpoint, form));
}

/** An uploaded picture as the forms keep it: the two columns the tables store, and the address to show it. */
export interface StoredImage {
  image_name: string;
  dir_name: string;
  url: string;
}

/** Stores one picture through `upload/image` (the server checks it really is a picture). */
export async function uploadImage(file: File): Promise<StoredImage> {
  const res = await uploadFile("upload/image", file);
  return {
    image_name: String(res.image_name ?? ""),
    dir_name: String(res.dir_name ?? ""),
    url: String(res.url ?? ""),
  };
}
