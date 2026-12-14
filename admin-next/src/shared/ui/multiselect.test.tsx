import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import type { ComboboxOption } from "./Combobox";
import { MultiSelect, selectionSummary } from "./MultiSelect";

const OPTIONS: ComboboxOption[] = [
  { value: "1", label: "Ann Lee", hint: "ann@example.com" },
  { value: "2", label: "Bob Ray", hint: "bob@example.com" },
  { value: "3", label: "Cy Dow" },
];

function Harness({ onChange }: { onChange?: (v: string[]) => void }) {
  const [values, setValues] = useState<string[]>([]);
  return (
    <MultiSelect
      aria-label="Customer"
      options={OPTIONS}
      values={values}
      allLabel="All Customers"
      onChange={(next) => {
        setValues(next);
        onChange?.(next);
      }}
    />
  );
}

describe("selectionSummary", () => {
  it("says all, the one name, or how many", () => {
    expect(selectionSummary(OPTIONS, [], "All Customers")).toBe("All Customers");
    expect(selectionSummary(OPTIONS, ["2"], "All Customers")).toBe("Bob Ray");
    expect(selectionSummary(OPTIONS, ["1", "3"], "All Customers")).toBe("2 selected");
  });
});

describe("MultiSelect", () => {
  it("ticks several options and stays open, and the first row clears them", async () => {
    const user = userEvent.setup();
    const picked: string[][] = [];
    render(<Harness onChange={(v) => picked.push(v)} />);
    const button = screen.getByRole("button", { name: "Customer" });
    expect(button).toHaveTextContent("All Customers");

    await user.click(button);
    await user.click(screen.getByRole("option", { name: /Ann Lee/ }));
    await user.click(screen.getByRole("option", { name: /Cy Dow/ }));
    expect(picked.at(-1)).toEqual(["1", "3"]);
    expect(screen.getByRole("listbox")).toBeInTheDocument(); // still open
    expect(button).toHaveTextContent("2 selected");

    await user.click(screen.getByRole("option", { name: /Ann Lee/ })); // un-tick
    expect(picked.at(-1)).toEqual(["3"]);
    await user.click(screen.getByRole("option", { name: "All Customers" }));
    expect(picked.at(-1)).toEqual([]);
  });

  it("narrows the list while typing, also by the second line", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByRole("button", { name: "Customer" }));
    await user.type(screen.getByPlaceholderText("Search..."), "bob@");
    expect(screen.getByRole("option", { name: /Bob Ray/ })).toBeInTheDocument();
    expect(screen.queryByRole("option", { name: /Ann Lee/ })).not.toBeInTheDocument();
    await user.clear(screen.getByPlaceholderText("Search..."));
    await user.type(screen.getByPlaceholderText("Search..."), "zzz");
    expect(screen.getByText("Nothing found")).toBeInTheDocument();
  });
});

describe("MultiSelect as tags", () => {
  function Tags() {
    const [values, setValues] = useState<string[]>([]);
    return (
      <MultiSelect
        chips
        aria-label="Stores"
        options={OPTIONS}
        values={values}
        allLabel="Select Store"
        onChange={setValues}
      />
    );
  }

  it("shows the hint when empty, a tag for each ticked option, and no 'all' row", async () => {
    const user = userEvent.setup();
    render(<Tags />);
    expect(screen.getByText("Select Store")).toBeInTheDocument();
    await user.click(screen.getByRole("combobox", { name: "Stores" }));
    expect(screen.queryByRole("option", { name: /Select Store/ })).not.toBeInTheDocument();
    await user.click(screen.getByRole("option", { name: /Ann Lee/ }));
    await user.click(screen.getByRole("option", { name: /Cy Dow/ }));
    expect(screen.getByRole("button", { name: "Remove Ann Lee" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Remove Cy Dow" })).toBeInTheDocument();
    expect(screen.queryByText("Select Store")).not.toBeInTheDocument();
  });

  it("removes a tag with its cross, and everything with the clear button", async () => {
    const user = userEvent.setup();
    render(<Tags />);
    await user.click(screen.getByRole("combobox", { name: "Stores" }));
    await user.click(screen.getByRole("option", { name: /Ann Lee/ }));
    await user.click(screen.getByRole("option", { name: /Bob Ray/ }));
    await user.keyboard("{Escape}");
    await user.click(screen.getByRole("button", { name: "Remove Ann Lee" }));
    expect(screen.queryByRole("button", { name: "Remove Ann Lee" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Remove Bob Ray" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Clear all" }));
    expect(screen.getByText("Select Store")).toBeInTheDocument();
  });
});
