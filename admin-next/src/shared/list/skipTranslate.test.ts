import { describe, expect, it } from "vitest";
import { isSkipped, readPrefs, skipKeyOf } from "./skipTranslate";

describe("skip translation for list values", () => {
  it("skips every list until it is switched off", () => {
    expect(isSkipped({}, "product-list")).toBe(true);
    expect(isSkipped({ "product-list": false }, "product-list")).toBe(false);
  });
  it("finds the list from the page, also below it", () => {
    expect(skipKeyOf("/product/product-list")).toBe("product-list");
    expect(skipKeyOf("/product/product-list/2")).toBe("product-list");
    expect(skipKeyOf("/product/add-product")).toBeNull();
    expect(skipKeyOf(null)).toBeNull();
  });
  it("reads saved choices safely", () => {
    expect(readPrefs('{"a":false,"b":"x"}')).toEqual({ a: false });
    expect(readPrefs("not json")).toEqual({});
    expect(readPrefs("[1]")).toEqual({});
    expect(readPrefs(null)).toEqual({});
  });
});
