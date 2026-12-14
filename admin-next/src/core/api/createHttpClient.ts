import { ApiError } from "./ApiError";
import { buildQuery, joinUrl } from "./query";
import type {
  HttpClient,
  RequestContext,
  RequestInterceptor,
  RequestOptions,
  ResponseInterceptor,
} from "./types";

export interface HttpClientConfig {
  baseUrl: string;
  requestInterceptors?: RequestInterceptor[];
  responseInterceptors?: ResponseInterceptor[];
  /** Injectable for tests and for server-side use. */
  fetchImpl?: typeof fetch;
}

async function readBody(res: Response): Promise<unknown> {
  const text = await res.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

function errorMessage(body: unknown, fallback: string): string {
  if (body && typeof body === "object" && "message" in body && typeof body.message === "string") {
    return body.message;
  }
  return fallback;
}

export function createHttpClient(config: HttpClientConfig): HttpClient {
  const { baseUrl, requestInterceptors = [], responseInterceptors = [] } = config;
  const doFetch = config.fetchImpl ?? ((...args) => fetch(...args));

  async function request<T>(
    method: string,
    path: string,
    body: unknown,
    options: RequestOptions = {},
  ): Promise<T> {
    const ctx: RequestContext = {
      url: joinUrl(baseUrl, path) + buildQuery(options.params),
      headers: new Headers(options.headers),
      skipAuth: options.skipAuth ?? false,
    };
    ctx.headers.set("Accept", "application/json");

    let payload: BodyInit | undefined;
    if (body instanceof FormData) {
      payload = body; // the browser sets the multipart boundary
    } else if (body !== undefined) {
      ctx.headers.set("Content-Type", "application/json");
      payload = JSON.stringify(body);
    }

    for (const intercept of requestInterceptors) await intercept(ctx);

    let res: Response;
    try {
      res = await doFetch(ctx.url, {
        method,
        headers: ctx.headers,
        body: payload,
        signal: options.signal,
      });
    } catch (cause) {
      if (cause instanceof DOMException && cause.name === "AbortError") throw cause;
      throw new ApiError("Network error. Please check your connection.", 0, cause);
    }

    for (const intercept of responseInterceptors) await intercept({ status: res.status, ctx });

    const data = await readBody(res);
    if (!res.ok)
      throw new ApiError(errorMessage(data, res.statusText || "Request failed"), res.status, data);
    return data as T;
  }

  return {
    get: (path, options) => request("GET", path, undefined, options),
    post: (path, body, options) => request("POST", path, body, options),
    put: (path, body, options) => request("PUT", path, body, options),
    patch: (path, body, options) => request("PATCH", path, body, options),
    delete: (path, options) => request("DELETE", path, undefined, options),
  };
}
