import { env } from '@/config/env';
import { COOKIE_KEYS } from '@/config/storage-keys';
import { appCookies } from '@/lib/cookies';
import { toLanguage } from '@/i18n/config';
import { ApiError, GENERIC_ERROR_MESSAGE, type ApiResponse } from './types';

/** India-only (country_id = 1). */
const DEFAULT_COUNTRY_ID = 1;

type Params = Record<string, unknown>;

let resolveCountryId: () => number = () => DEFAULT_COUNTRY_ID;
const unauthorizedListeners = new Set<() => void>();

/** Lets the location feature supply the `country-id` header. */
export function setCountryIdResolver(resolver: () => number) {
  resolveCountryId = resolver;
}

/** Called when the API rejects the current token (HTTP 401). Returns an unsubscribe fn. */
export function onUnauthorized(listener: () => void) {
  unauthorizedListeners.add(listener);
  return () => {
    unauthorizedListeners.delete(listener);
  };
}

/**
 * Query params are serialised the way the Angular RequestService did:
 * arrays/objects as JSON, null/undefined dropped.
 */
function serializeParams(params: Params) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null) continue;
    search.append(key, typeof value === 'object' ? JSON.stringify(value) : String(value));
  }
  return search.toString();
}

type Method = 'GET' | 'POST' | 'PUT' | 'DELETE';

/** `url` is relative to the API root unless it is absolute. */
function buildUrl(url: string, params: Params) {
  const base = /^https?:\/\//i.test(url) ? url : `${env.apiUrl.replace(/\/+$/, '')}/${url.replace(/^\/+/, '')}`;
  const query = serializeParams(params);
  return query ? `${base}${base.includes('?') ? '&' : '?'}${query}` : base;
}

/** The reply body: JSON when it parses, else the raw text (empty replies become ''). */
async function readBody(response: Response): Promise<unknown> {
  const text = await response.text();
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

/**
 * One API call. Replaces the Angular AuthInterceptor and the per-method
 * language_code handling: every request carries the language, country and
 * token. Plain fetch instead of axios keeps ~55KB of JavaScript off every page.
 */
async function request<T>(method: Method, url: string, params: Params = {}, body?: unknown): Promise<T> {
  const headers = new Headers({ Accept: 'application/json, text/plain, */*', 'country-id': String(resolveCountryId()) });
  const token = appCookies.get(COOKIE_KEYS.token);
  if (token) headers.set('Authorization', `Bearer ${token}`);

  // FormData is left to the browser so it adds the multipart boundary; anything else goes as JSON.
  let payload: BodyInit | undefined;
  if (body instanceof FormData) {
    payload = body;
  } else if (body !== undefined) {
    headers.set('Content-Type', 'application/json');
    payload = JSON.stringify(body);
  }

  let response: Response;
  try {
    response = await fetch(buildUrl(url, { language_code: toLanguage(appCookies.get(COOKIE_KEYS.language)), ...params }), { method, headers, body: payload });
  } catch {
    throw new ApiError('Unable to reach the server. Check your connection.');
  }

  const data = await readBody(response).catch(() => undefined);
  const envelope = data && typeof data === 'object' ? (data as Partial<ApiResponse>) : undefined;

  if (!response.ok) {
    if (response.status === 401 && appCookies.get(COOKIE_KEYS.token)) {
      unauthorizedListeners.forEach((listener) => listener());
    }
    throw new ApiError(envelope?.message || GENERIC_ERROR_MESSAGE, { httpStatus: response.status, payload: data });
  }

  // The API reports most business failures as 200 + `status: false`.
  if (envelope?.status === false) {
    throw new ApiError(envelope.message || GENERIC_ERROR_MESSAGE, { payload: data });
  }

  return data as T;
}

/**
 * Typed API helpers. Each resolves with the full response body and rejects
 * with an `ApiError` on network errors, non-2xx and `status: false`.
 */
export const api = {
  get: <T = ApiResponse>(url: string, params?: Params) => request<T>('GET', url, params),

  /** `body` is sent as JSON, or as multipart when it is a FormData. */
  post: <T = ApiResponse>(url: string, body?: unknown, params?: Params) => request<T>('POST', url, params, body),

  put: <T = ApiResponse>(url: string, body?: unknown, params?: Params) => request<T>('PUT', url, params, body),

  delete: <T = ApiResponse>(url: string, params?: Params) => request<T>('DELETE', url, params),
};
