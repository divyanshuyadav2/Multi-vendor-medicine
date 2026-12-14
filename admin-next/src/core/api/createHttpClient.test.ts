// @vitest-environment node
import { createServer, type IncomingMessage, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import {
  ApiError,
  bearerToken,
  countryId,
  createHttpClient,
  onUnauthorized,
  unwrapEnvelope,
} from "./index";

interface Seen {
  method?: string;
  url?: string;
  headers: IncomingMessage["headers"];
  body: string;
}
let server: Server;
let baseUrl: string;
let last: Seen;

beforeAll(async () => {
  server = createServer((req, res) => {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      last = { method: req.method, url: req.url, headers: req.headers, body };
      res.setHeader("Content-Type", "application/json");
      if (req.url?.startsWith("/api/v1/secure")) {
        res.statusCode = 401;
        res.end(JSON.stringify({ message: "Unauthenticated." }));
      } else if (req.url?.startsWith("/api/v1/business-fail")) {
        res.end(JSON.stringify({ status: false, message: "Invalid credentials" }));
      } else if (req.url?.startsWith("/api/v1/broken")) {
        res.statusCode = 500;
        res.end("not json");
      } else {
        res.end(JSON.stringify({ status: true, data: [1, 2] }));
      }
    });
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  baseUrl = ` http://127.0.0.1:${(server.address() as AddressInfo).port}/api/v1/`; // leading space on purpose (Angular env had one)
});
afterAll(() => new Promise<void>((r) => server.close(() => r())));

const rejected = (e: unknown): ApiError => {
  if (!(e instanceof ApiError)) throw e;
  return e;
};

const make = (extra: Parameters<typeof createHttpClient>[0]["responseInterceptors"] = []) =>
  createHttpClient({
    baseUrl,
    requestInterceptors: [bearerToken(() => "tok123"), countryId(() => 7)],
    responseInterceptors: extra,
  });

describe("createHttpClient (real HTTP)", () => {
  it("sends bearer token, country-id and encoded query on GET", async () => {
    const res = await make().get<{ data: number[] }>("product/list", {
      params: { q: "a b", page: 2, skip: undefined },
    });
    expect(res.data).toEqual([1, 2]);
    expect(last.url).toBe("/api/v1/product/list?q=a+b&page=2");
    expect(last.headers.authorization).toBe("Bearer tok123");
    expect(last.headers["country-id"]).toBe("7");
  });

  it("omits auth headers when skipAuth is set, and posts JSON", async () => {
    await make().post("login", { email: "a@b.c" }, { skipAuth: true });
    expect(last.method).toBe("POST");
    expect(last.headers.authorization).toBeUndefined();
    expect(last.headers["country-id"]).toBeUndefined();
    expect(last.headers["content-type"]).toBe("application/json");
    expect(JSON.parse(last.body)).toEqual({ email: "a@b.c" });
  });

  it("does not force JSON content-type for FormData", async () => {
    const form = new FormData();
    form.append("file", new Blob(["x"]), "x.txt");
    await make().post("store/upload-document", form);
    expect(last.headers["content-type"]).toMatch(/^multipart\/form-data; boundary=/);
  });

  it("throws ApiError with the backend message and calls the 401 handler", async () => {
    const handler = vi.fn();
    const client = make([onUnauthorized(handler)]);
    const err = await client.get("secure").then(() => {
      throw new Error("expected request to fail");
    }, rejected);
    expect(err).toBeInstanceOf(ApiError);
    expect(err.message).toBe("Unauthenticated.");
    expect(err.isUnauthorized).toBe(true);
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it("does not trigger the 401 handler for skipAuth requests (wrong password on login)", async () => {
    const handler = vi.fn();
    await make([onUnauthorized(handler)])
      .get("secure", { skipAuth: true })
      .catch(() => undefined);
    expect(handler).not.toHaveBeenCalled();
  });

  it("falls back to status text for non-JSON error bodies", async () => {
    const err = await make()
      .get("broken")
      .then(() => {
        throw new Error("expected request to fail");
      }, rejected);
    expect(err).toBeInstanceOf(ApiError);
    expect(err.status).toBe(500);
  });

  it("turns status:false envelopes into ApiError via unwrapEnvelope", async () => {
    const res = await make().get<{ status: boolean; message: string }>("business-fail");
    expect(() => unwrapEnvelope(res)).toThrow("Invalid credentials");
  });

  it("also treats Laravel validation failures (success:false) as errors", () => {
    expect(() => unwrapEnvelope({ success: false, message: "The email must be valid." })).toThrow(
      "The email must be valid.",
    );
  });

  it("maps network failure to ApiError status 0", async () => {
    const client = createHttpClient({ baseUrl: "http://127.0.0.1:1/", requestInterceptors: [] });
    const err = await client.get("x").then(() => {
      throw new Error("expected request to fail");
    }, rejected);
    expect(err).toBeInstanceOf(ApiError);
    expect(err.status).toBe(0);
  });
});
