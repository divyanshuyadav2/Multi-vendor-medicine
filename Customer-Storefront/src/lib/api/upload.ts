import { api } from './client';
import { ENDPOINTS } from './endpoints';
import type { ApiResponse } from './types';

interface UploadResponse extends ApiResponse {
  url?: string | { Location?: string };
}

/** 8-digit id the upload endpoint files the document under when there is no user id. */
const randomIncrementId = () => Math.floor(10_000_000 + Math.random() * 90_000_000);

/**
 * Uploads an image or video through the API (it stores the file in the bucket)
 * and returns the public URL. Used for profile pictures and review media.
 */
export async function uploadStoreDocument(file: File, incrementId: number = randomIncrementId()) {
  const form = new FormData();
  form.append('increment_id', String(incrementId));
  form.append('document_type', 'store');
  form.append('document', file);
  const response = await api.post<UploadResponse>(ENDPOINTS.vendor.storeUploadDocument, form);
  const url = typeof response.url === 'string' ? response.url : response.url?.Location;
  if (!url) throw new Error(response.message || 'Upload failed');
  return url;
}
