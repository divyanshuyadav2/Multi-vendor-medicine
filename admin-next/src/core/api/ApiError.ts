/** Single error type thrown by the client. UI reads `.message` exactly like the Angular `err.message`. */
export class ApiError extends Error {
  constructor(
    message: string,
    /** HTTP status, or 0 for network failures. */
    readonly status: number,
    /** Parsed backend error body (Angular rethrew `error.error`). */
    readonly body: unknown = null,
  ) {
    super(message);
    this.name = "ApiError";
  }

  get isUnauthorized() {
    return this.status === 401;
  }
}
