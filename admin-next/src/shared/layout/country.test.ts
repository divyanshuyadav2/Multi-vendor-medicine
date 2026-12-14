import { currentCountry, switchableCountries } from "./country";

describe("country switcher", () => {
  it("admins can switch between both countries", () => {
    expect(switchableCountries("admin", 1).map((c) => c.name)).toEqual(["India", "Panama"]);
  });
  it("other users only see their own country", () => {
    expect(switchableCountries("vendor", 2).map((c) => c.name)).toEqual(["Panama"]);
    expect(switchableCountries("staff", 1).map((c) => c.name)).toEqual(["India"]);
  });
  it("defaults to India like Angular", () => {
    expect(currentCountry(null).name).toBe("India");
    expect(currentCountry(2).name).toBe("Panama");
  });
});
