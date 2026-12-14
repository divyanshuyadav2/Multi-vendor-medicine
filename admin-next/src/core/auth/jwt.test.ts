import { decodeJwtExp, isTokenExpired } from "./jwt";

const b64 = (o: object) =>
  btoa(JSON.stringify(o)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const jwt = (exp?: number) =>
  `${b64({ alg: "RS256" })}.${b64(exp === undefined ? {} : { exp })}.sig`;

describe("jwt", () => {
  it("reads exp", () => expect(decodeJwtExp(jwt(2000000000))).toBe(2000000000));
  it("detects expiry", () => {
    expect(isTokenExpired(jwt(1000), 2_000_000)).toBe(true);
    expect(isTokenExpired(jwt(4_000_000_000), 2_000_000)).toBe(false);
  });
  it("treats unreadable or exp-less tokens as not expired (backend decides)", () => {
    expect(isTokenExpired("garbage")).toBe(false);
    expect(isTokenExpired(jwt(undefined))).toBe(false);
  });
});
