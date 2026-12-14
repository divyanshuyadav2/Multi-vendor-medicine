/**
 * Envelope returned by the Theia API. Business failures usually come back as
 * HTTP 200 with `status: false`, so the client checks both.
 */
export interface ApiResponse<TData = unknown> {
  status: boolean;
  message: string;
  code?: number;
  data?: TData;
}

/** Envelope of the list endpoints. */
export interface RecordsResponse<T> extends ApiResponse {
  records?: T;
}

export class ApiError extends Error {
  /** HTTP status, or `undefined` for network errors and `status: false` replies. */
  readonly httpStatus?: number;
  /** Raw response body, for screens that need extra fields from a failure. */
  readonly payload?: unknown;

  constructor(message: string, options: { httpStatus?: number; payload?: unknown } = {}) {
    super(message);
    this.name = 'ApiError';
    this.httpStatus = options.httpStatus;
    this.payload = options.payload;
  }
}

export const GENERIC_ERROR_MESSAGE = 'Something went wrong. Please try again.';

export function errorMessage(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  return GENERIC_ERROR_MESSAGE;
}

/** The server's own message when there is one, else `fallback` (Angular showed the server message). */
export function apiMessage(error: unknown, fallback: string): string {
  return error instanceof ApiError && error.message ? error.message : fallback;
}
