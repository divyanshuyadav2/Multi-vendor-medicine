export type QueryValue = string | number | boolean | null | undefined;
export type QueryParams = Record<string, QueryValue>;

export interface RequestOptions {
  /** Query string. Replaces Angular's GET/DELETE `data` argument. null/undefined are omitted. */
  params?: QueryParams;
  /** Skip auth-related interceptors (login, forgot password, OTP, reset password). */
  skipAuth?: boolean;
  signal?: AbortSignal;
  headers?: Record<string, string>;
}

/** What feature code depends on (Dependency Inversion). Fetch is an implementation detail. */
export interface HttpClient {
  get<T>(path: string, options?: RequestOptions): Promise<T>;
  post<T>(path: string, body?: unknown, options?: RequestOptions): Promise<T>;
  put<T>(path: string, body?: unknown, options?: RequestOptions): Promise<T>;
  patch<T>(path: string, body?: unknown, options?: RequestOptions): Promise<T>;
  delete<T>(path: string, options?: RequestOptions): Promise<T>;
}

export interface RequestContext {
  url: string;
  headers: Headers;
  skipAuth: boolean;
}

/** Runs before every request. Add headers here (open for extension, closed for modification). */
export type RequestInterceptor = (ctx: RequestContext) => void | Promise<void>;

/** Runs after every response, before errors are thrown (e.g. global 401 handling). */
export type ResponseInterceptor = (res: {
  status: number;
  ctx: RequestContext;
}) => void | Promise<void>;

/**
 * Backend envelope used across the Laravel API: HTTP 200 can still carry `status: false`.
 * Kept so the Python backend can stay contract-compatible.
 */
export interface ApiEnvelope {
  status?: boolean;
  /** Laravel validation failures use `success` instead of `status`. */
  success?: boolean;
  message?: string;
}
