import { describe, expect, it } from "vitest";
import { money, shortMoney, wholeMoney } from "./money";

describe("amounts in rupees", () => {
  it("writes rupees and paise with Indian digit grouping", () => {
    expect(money(1234567.5)).toBe("₹12,34,567.50");
    expect(money("5")).toBe("₹5.00");
    expect(money(null)).toBe("₹0.00");
    expect(money("abc")).toBe("₹0.00");
  });

  it("rounds to whole rupees for chart axes", () => {
    expect(wholeMoney(123456.7)).toBe("₹1,23,457");
  });

  it("drops the paise of a round price", () => {
    expect(shortMoney(25)).toBe("₹25");
    expect(shortMoney("24.99")).toBe("₹24.99");
  });
});
