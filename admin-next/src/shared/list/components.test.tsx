import { act, fireEvent, render, screen } from "@testing-library/react";
import { AlphabetFilter } from "./AlphabetFilter";
import { DataTable, type Column } from "./DataTable";
import { Pagination } from "./Pagination";
import { ResultsPerPage } from "./ResultsPerPage";
import { SearchBox } from "./SearchBox";

interface Row {
  id: number;
  name: string;
}
const columns: Column<Row>[] = [
  { key: "no", header: "S.No", cell: (_r, i) => i + 1 },
  { key: "name", header: "Name", sortKey: "attribute_name", cell: (r) => r.name },
];
const rows: Row[] = [
  { id: 7, name: "Color" },
  { id: 9, name: "Size" },
];

describe("DataTable", () => {
  it("renders rows, with S.No as the position on the page", () => {
    render(<DataTable columns={columns} rows={rows} getRowId={(r) => r.id} />);
    expect(screen.getByText("Color")).toBeInTheDocument();
    expect(screen.getAllByRole("row")[2]).toHaveTextContent("2Size");
  });

  it("calls onSort with the server sort key only for sortable columns", () => {
    const onSort = vi.fn();
    render(<DataTable columns={columns} rows={rows} getRowId={(r) => r.id} onSort={onSort} />);
    fireEvent.click(screen.getByRole("button", { name: "Name" }));
    expect(onSort).toHaveBeenCalledWith("attribute_name");
    expect(screen.queryByRole("button", { name: "S.No" })).toBeNull();
  });

  it("exposes the sort state to assistive tech", () => {
    render(
      <DataTable
        columns={columns}
        rows={rows}
        getRowId={(r) => r.id}
        onSort={vi.fn()}
        sort={{ orderBy: "attribute_name", orderTo: "desc" }}
      />,
    );
    expect(screen.getByRole("columnheader", { name: "Name" })).toHaveAttribute(
      "aria-sort",
      "descending",
    );
    expect(screen.getByRole("columnheader", { name: "S.No" })).not.toHaveAttribute("aria-sort");
  });

  it("shows the empty message only when not loading", () => {
    const { rerender } = render(
      <DataTable
        columns={columns}
        rows={[]}
        getRowId={(r) => r.id}
        emptyText="No product attribute created yet"
      />,
    );
    expect(screen.getByText("No product attribute created yet")).toBeInTheDocument();
    rerender(
      <DataTable columns={columns} rows={[]} getRowId={(r) => r.id} emptyText="x" loading />,
    );
    expect(screen.queryByText("x")).toBeNull();
  });
});

describe("Pagination", () => {
  it("shows the range and changes page", () => {
    const onPageChange = vi.fn();
    render(<Pagination page={2} perPage={10} total={45} onPageChange={onPageChange} />);
    expect(screen.getByRole("status")).toHaveTextContent("Showing 11 to 20 of 45 entries");
    fireEvent.click(screen.getByRole("button", { name: "Next page" }));
    fireEvent.click(screen.getByRole("button", { name: "5" }));
    expect(onPageChange).toHaveBeenNthCalledWith(1, 3);
    expect(onPageChange).toHaveBeenNthCalledWith(2, 5);
    expect(screen.getByRole("button", { name: "2" })).toHaveAttribute("aria-current", "page");
  });
  it("disables previous on the first page and next on the last", () => {
    const { rerender } = render(
      <Pagination page={1} perPage={10} total={25} onPageChange={vi.fn()} />,
    );
    expect(screen.getByRole("button", { name: "Previous page" })).toBeDisabled();
    rerender(<Pagination page={3} perPage={10} total={25} onPageChange={vi.fn()} />);
    expect(screen.getByRole("button", { name: "Next page" })).toBeDisabled();
  });
  it("renders nothing without records", () => {
    const { container } = render(
      <Pagination page={1} perPage={10} total={0} onPageChange={vi.fn()} />,
    );
    expect(container).toBeEmptyDOMElement();
  });
});

describe("SearchBox", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("commits after a pause, not on every keystroke", () => {
    const onCommit = vi.fn();
    render(<SearchBox value="" onCommit={onCommit} />);
    const input = screen.getByRole("searchbox");
    fireEvent.change(input, { target: { value: "ab" } });
    fireEvent.change(input, { target: { value: "abc" } });
    act(() => vi.advanceTimersByTime(399));
    expect(onCommit).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(2));
    expect(onCommit).toHaveBeenCalledTimes(1);
    expect(onCommit).toHaveBeenCalledWith("abc");
  });
  it("commits immediately on Enter", () => {
    const onCommit = vi.fn();
    render(<SearchBox value="" onCommit={onCommit} />);
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "xyz" } });
    fireEvent.submit(screen.getByRole("search"));
    expect(onCommit).toHaveBeenCalledWith("xyz");
  });
  it("sends the words with single spaces: a pasted tab or extra spaces are dropped", () => {
    const onCommit = vi.fn();
    render(<SearchBox value="" onCommit={onCommit} />);
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "\tStore   Manager " } });
    act(() => vi.advanceTimersByTime(401));
    expect(onCommit).toHaveBeenCalledTimes(1);
    expect(onCommit).toHaveBeenCalledWith("Store Manager");
  });
  it("does not commit again when the cleaned words are the ones already searched", () => {
    const onCommit = vi.fn();
    render(<SearchBox value="DY Y" onCommit={onCommit} />);
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: " DY  Y " } });
    act(() => vi.advanceTimersByTime(1000));
    expect(onCommit).not.toHaveBeenCalled();
  });
  it("follows the URL when the keyword is reset from outside", () => {
    const { rerender } = render(<SearchBox value="abc" onCommit={vi.fn()} />);
    expect(screen.getByRole("searchbox")).toHaveValue("abc");
    rerender(<SearchBox value="" onCommit={vi.fn()} />);
    expect(screen.getByRole("searchbox")).toHaveValue("");
  });
});

describe("AlphabetFilter and ResultsPerPage", () => {
  it("marks the active letter and reports clicks", () => {
    const onChange = vi.fn();
    render(<AlphabetFilter value="All" onChange={onChange} />);
    expect(screen.getByRole("button", { name: "All" })).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByRole("button", { name: "K" }));
    expect(onChange).toHaveBeenCalledWith("K");
    expect(screen.getAllByRole("button")).toHaveLength(27);
  });
  it("offers Angular's page sizes and reports a number", () => {
    const onChange = vi.fn();
    render(<ResultsPerPage value={10} onChange={onChange} />);
    const select = screen.getByRole("combobox");
    expect(Array.from(select.querySelectorAll("option")).map((o) => o.value)).toEqual([
      "10",
      "20",
      "50",
      "100",
      "200",
      "250",
    ]);
    fireEvent.change(select, { target: { value: "50" } });
    expect(onChange).toHaveBeenCalledWith(50);
  });
});
