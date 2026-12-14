import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { ServerListTable } from "./ServerListTable";
import type { Column } from "./DataTable";

const replace = vi.fn();
let query = "";
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace }),
  usePathname: () => "/category/category-list",
  useSearchParams: () => new URLSearchParams(query),
}));

interface Row {
  id: number;
  name: string;
}
const columns: Column<Row>[] = [
  { key: "name", header: "Name", sortKey: "name", cell: (r) => r.name },
];

function setup(options: { alphabet?: boolean; total?: number } = {}) {
  const fetcher = vi.fn().mockResolvedValue({
    records: options.total === 0 ? [] : [{ id: 1, name: "Phones" }],
    total: options.total ?? 25,
  });
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ServerListTable
        queryKey="t"
        fetcher={fetcher}
        columns={columns}
        getRowId={(r) => r.id}
        emptyText="Nothing yet"
        alphabet={options.alphabet}
      />
    </QueryClientProvider>,
  );
  return fetcher;
}

beforeEach(() => {
  replace.mockClear();
  query = "";
});

describe("ServerListTable", () => {
  it("loads rows with the URL's list state and shows the entries summary", async () => {
    query = "page=2&per_page=10";
    const fetcher = setup();
    expect(await screen.findByText("Phones")).toBeInTheDocument();
    expect(fetcher.mock.calls[0][0]).toMatchObject({ page: 2, perPage: 10 });
    expect(screen.getByText("Showing 11 to 20 of 25 entries")).toBeInTheDocument();
  });

  it("moves to another page through the URL", async () => {
    setup();
    await screen.findByText("Phones");
    fireEvent.click(screen.getByRole("button", { name: "2" }));
    expect(replace).toHaveBeenCalledWith(expect.stringContaining("page=2"), { scroll: false });
  });

  it("shows the A-Z filter only when asked", async () => {
    setup({ alphabet: true });
    await screen.findByText("Phones");
    expect(screen.getByRole("group", { name: "Filter by first letter" })).toBeInTheDocument();
  });

  it("has no A-Z filter by default, and shows the empty text", async () => {
    setup({ total: 0 });
    expect(await screen.findByText("Nothing yet")).toBeInTheDocument();
    expect(screen.queryByRole("group", { name: "Filter by first letter" })).toBeNull();
  });
});
