import { describe, expect, it } from "vitest";
import { money, shortDate } from "./format";
import { isFinal, nextStatuses, stepDone, timeline } from "./status";
import { pickupCodeIn } from "./useQrScanner";

describe("what an order item can become", () => {
  it("only moves forward, or to cancelled", () => {
    expect(nextStatuses("ordered", false)).toEqual(["packed", "shipped", "delivered", "cancelled"]);
    expect(nextStatuses("packed", false)).toEqual(["shipped", "delivered", "cancelled"]);
    expect(nextStatuses("shipped", false)).toEqual(["delivered", "cancelled"]);
  });

  it("skips shipped for a self pickup", () => {
    expect(nextStatuses("ordered", true)).toEqual(["packed", "delivered", "cancelled"]);
  });

  it("is locked once delivered or cancelled", () => {
    expect(nextStatuses("delivered", false)).toEqual([]);
    expect(nextStatuses("cancelled", true)).toEqual([]);
    expect(isFinal("delivered") && isFinal("cancelled") && !isFinal("packed")).toBe(true);
  });
});

describe("the progress bar", () => {
  it("marks the steps reached and nothing for a cancelled order", () => {
    expect(timeline(false)).toEqual(["ordered", "packed", "shipped", "delivered"]);
    expect(
      ["ordered", "packed", "shipped", "delivered"].map((s) => stepDone("packed", s, false)),
    ).toEqual([true, true, false, false]);
    expect(stepDone("cancelled", "ordered", false)).toBe(false);
    expect(stepDone("packed", "delivered", true)).toBe(false);
  });
});

describe("the pickup code in a QR code", () => {
  it("is found in the plain code, JSON or text, and nothing else counts", () => {
    expect(pickupCodeIn("123456")).toBe("123456");
    expect(pickupCodeIn('{"otp":"654321","order":"A1"}')).toBe("654321");
    expect(pickupCodeIn("Pickup code: 111222 thanks")).toBe("111222");
    expect(pickupCodeIn("12345")).toBe("");
    expect(pickupCodeIn("https://example.com")).toBe("");
  });
});

describe("money", () => {
  it("writes the order's own currency and falls back to dollars for a bad code", () => {
    expect(money("1067", "usd")).toBe("$1,067.00");
    expect(money("5", "inr")).toContain("5.00");
    expect(money("5", "not-a-currency")).toBe("$5.00");
    expect(money(null)).toBe("$0.00");
  });
});

describe("shortDate", () => {
  it("writes a stored time like the old admin (month/day/year, hour:minute AM or PM) and keeps the wall time", () => {
    expect(shortDate("2026-10-16 06:25:00")).toBe("10/16/26, 6:25 AM");
    expect(shortDate("2026-10-09 13:00:47")).toBe("10/9/26, 1:00 PM");
    expect(shortDate(null)).toBe("—");
    expect(shortDate("not a date")).toBe("not a date");
  });
});
