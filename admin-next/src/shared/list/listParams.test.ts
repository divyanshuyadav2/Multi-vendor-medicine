import {
  describeRange,
  nextSortDirection,
  pageCount,
  pageWindow,
  parseListParams,
  serializeListParams,
  toApiParams,
} from "./listParams";

const qs = (s: string) => new URLSearchParams(s);

describe("list URL state", () => {
  it("uses defaults for an empty URL", () => {
    expect(parseListParams(qs(""))).toEqual({
      page: 1,
      perPage: 10,
      keyword: "",
      orderBy: "",
      orderTo: "",
      alphabet: "All",
    });
  });
  it("reads every field", () => {
    const p = parseListParams(
      qs("page=3&per_page=50&keyword=abc&orderby=created_at&orderto=desc&alphabetic_search=K"),
    );
    expect(p).toEqual({
      page: 3,
      perPage: 50,
      keyword: "abc",
      orderBy: "created_at",
      orderTo: "desc",
      alphabet: "K",
    });
  });
  it("rejects bad values instead of sending them to the API", () => {
    const p = parseListParams(qs("page=-4&per_page=7&orderto=sideways&alphabetic_search=zz"));
    expect(p).toMatchObject({ page: 1, perPage: 10, orderTo: "", alphabet: "All" });
    expect(parseListParams(qs("page=abc")).page).toBe(1);
  });
  it("round-trips and omits defaults", () => {
    const p = {
      page: 2,
      perPage: 20,
      keyword: "x y",
      orderBy: "name",
      orderTo: "asc" as const,
      alphabet: "B",
    };
    expect(parseListParams(serializeListParams(p))).toEqual(p);
    expect(serializeListParams(parseListParams(qs(""))).toString()).toBe("");
  });
  it("supports per-page defaults", () => {
    expect(parseListParams(qs(""), { perPage: 20 }).perPage).toBe(20);
    expect(
      serializeListParams(parseListParams(qs(""), { perPage: 20 }), { perPage: 20 }).toString(),
    ).toBe("");
  });
});

describe("sorting and API params", () => {
  it("cycles asc, desc, none like the Angular directive", () => {
    expect(nextSortDirection("")).toBe("asc");
    expect(nextSortDirection("asc")).toBe("desc");
    expect(nextSortDirection("desc")).toBe("");
  });
  it("builds the Laravel request parameters", () => {
    const p = parseListParams(qs("page=2&keyword=a&orderby=n&orderto=asc&alphabetic_search=C"));
    expect(toApiParams(p)).toEqual({
      orderby: "n",
      orderto: "asc",
      page: 2,
      per_page: 10,
      keyword: "a",
    });
    expect(toApiParams(p, { alphabet: true })).toMatchObject({ alphabetic_search: "C" });
  });
});

describe("paging math", () => {
  it("describes the visible range", () => {
    expect(describeRange(1, 10, 45)).toEqual({ from: 1, to: 10, total: 45 });
    expect(describeRange(5, 10, 45)).toEqual({ from: 41, to: 45, total: 45 });
    expect(describeRange(1, 10, 0)).toEqual({ from: 0, to: 0, total: 0 });
  });
  it("counts pages", () => {
    expect(pageCount(45, 10)).toBe(5);
    expect(pageCount(0, 10)).toBe(1);
  });
  it("builds a compact page window", () => {
    expect(pageWindow(1, 5)).toEqual([1, 2, 3, 4, 5]);
    expect(pageWindow(1, 20)).toEqual([1, 2, 3, 4, 5, "…", 20]);
    expect(pageWindow(10, 20)).toEqual([1, "…", 9, 10, 11, "…", 20]);
    expect(pageWindow(20, 20)).toEqual([1, "…", 16, 17, 18, 19, 20]);
  });
});

describe("extra filters", () => {
  const search = (q: string) => new URLSearchParams(q);
  it("are read from the address only when the page declares them, and written back when set", () => {
    expect(parseListParams(search("status=packed"))).not.toHaveProperty("filters");
    const p = parseListParams(search("status=packed&days=7&other=x"), {}, [
      "status",
      "store_id",
      "days",
    ]);
    expect(p.filters).toEqual({ status: "packed", store_id: "", days: "7" });
    expect(serializeListParams(p).toString()).toBe("status=packed&days=7");
    expect(toApiParams(p)).toMatchObject({ status: "packed", days: "7" });
    expect(toApiParams(p)).not.toHaveProperty("store_id");
  });
});
