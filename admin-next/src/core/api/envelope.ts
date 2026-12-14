import { ApiError } from "./ApiError";
import type { ApiEnvelope } from "./types";

/**
 * The Laravel API sometimes returns HTTP 200 with `status: false` and a message.
 * Validation failures use `success: false` instead of `status: false`. Both are handled.
 * Angular screens branch on `response.status`; this turns that into an ApiError once, in one place.
 */
export function unwrapEnvelope<T extends ApiEnvelope>(response: T): T {
  if (response.status === false || response.success === false)
    throw new ApiError(response.message ?? "Request failed", 200, response);
  return response;
}
