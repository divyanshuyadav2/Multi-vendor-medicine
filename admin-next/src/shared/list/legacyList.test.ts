import { DEFAULT_LIST_PARAMS } from "./listParams";
import { legacyListFetcher } from "./legacyList";

const get = vi.hoisted(() => vi.fn());
vi.mock("@/core/auth", () => ({ http: { get } }));

describe("legacyListFetcher", () => {
  beforeEach(() => get.mockReset());

  it("passes on the keys of the answer a page asks for (a report's summary) and sends the page's filters", async () => {
    get.mockResolvedValue({
      status: true,
      records: [],
      paginate: [{ total_records: 0 }],
      summary: { orders: 3 },
    });
    const result = await legacyListFetcher("admin/orders-report", { metaKeys: ["summary"] })(
      { ...DEFAULT_LIST_PARAMS, filters: { from_date: "2026-11-01", to_date: "" } },
      new AbortController().signal,
    );
    expect(result.meta).toEqual({ summary: { orders: 3 } });
    expect(get.mock.calls[0][1].params).toMatchObject({ from_date: "2026-11-01" });
    expect(get.mock.calls[0][1].params).not.toHaveProperty("to_date");
  });

  it("sends the list protocol and reads records and the total", async () => {
    get.mockResolvedValue({
      status: true,
      records: [{ id: 1 }],
      paginate: [{ total_records: 41 }],
    });
    const result = await legacyListFetcher<{ id: number }>("product/attribute/list")(
      {
        ...DEFAULT_LIST_PARAMS,
        page: 2,
        keyword: "siz",
        orderBy: "attribute_name",
        orderTo: "asc",
      },
      new AbortController().signal,
    );
    expect(result).toEqual({ records: [{ id: 1 }], total: 41 });
    expect(get.mock.calls[0][1].params).toMatchObject({
      page: 2,
      per_page: 10,
      keyword: "siz",
      orderby: "attribute_name",
      orderto: "asc",
    });
  });

  it("adds fixed extra parameters such as attribute_id", async () => {
    get.mockResolvedValue({ status: true, records: [], paginate: [{ total_records: 0 }] });
    await legacyListFetcher("product/attribute/value/list", { extra: { attribute_id: 64 } })(
      DEFAULT_LIST_PARAMS,
      new AbortController().signal,
    );
    expect(get.mock.calls[0][1].params).toMatchObject({ attribute_id: 64, page: 1 });
  });

  it("copes with a response that has no records or paginate", async () => {
    get.mockResolvedValue({ status: false, message: "Something went wrong" });
    expect(await legacyListFetcher("x")(DEFAULT_LIST_PARAMS, new AbortController().signal)).toEqual(
      { records: [], total: 0 },
    );
  });
});
