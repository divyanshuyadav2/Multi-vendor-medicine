import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import { Combobox, matchesQuery, type ComboboxOption } from "./Combobox";

const OPTIONS: ComboboxOption[] = [
  { value: "1", label: "Product Manager", hint: "Created by Ann" },
  { value: "2", label: "Product Manager", hint: "Created by Bob" },
  { value: "3", label: "Store Manager" },
];

function Harness({ onPick }: { onPick?: (v: string) => void }) {
  const [value, setValue] = useState("");
  return (
    <Combobox
      aria-label="Role"
      options={OPTIONS}
      value={value}
      onChange={(v) => {
        setValue(v);
        onPick?.(v);
      }}
      placeholder="Select Role"
    />
  );
}

describe("matchesQuery", () => {
  it("needs every word, in the label or the hint, ignoring case", () => {
    expect(matchesQuery(OPTIONS[0], "")).toBe(true);
    expect(matchesQuery(OPTIONS[0], "product ann")).toBe(true);
    expect(matchesQuery(OPTIONS[0], "product bob")).toBe(false);
    expect(matchesQuery(OPTIONS[2], "STORE")).toBe(true);
  });
});

describe("Combobox", () => {
  it("narrows the list while typing and shows a message when nothing matches", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByRole("combobox", { name: "Role" }));
    expect(screen.getAllByRole("option")).toHaveLength(3);
    await user.type(screen.getByPlaceholderText("Search..."), "store");
    expect(screen.getAllByRole("option")).toHaveLength(1);
    await user.clear(screen.getByPlaceholderText("Search..."));
    await user.type(screen.getByPlaceholderText("Search..."), "zzz");
    expect(screen.queryAllByRole("option")).toHaveLength(0);
    expect(screen.getByText("Nothing found")).toBeInTheDocument();
  });

  it("chooses with the keyboard and shows the choice", async () => {
    const user = userEvent.setup();
    const picked: string[] = [];
    render(<Harness onPick={(v) => picked.push(v)} />);
    await user.click(screen.getByRole("combobox", { name: "Role" }));
    await user.keyboard("{ArrowDown}{Enter}");
    expect(picked).toEqual(["2"]);
    expect(screen.getByRole("combobox", { name: "Role" })).toHaveTextContent("Product Manager");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("chooses with a click and closes on Escape without choosing", async () => {
    const user = userEvent.setup();
    const picked: string[] = [];
    render(<Harness onPick={(v) => picked.push(v)} />);
    await user.click(screen.getByRole("combobox", { name: "Role" }));
    await user.keyboard("{Escape}");
    expect(picked).toEqual([]);
    await user.click(screen.getByRole("combobox", { name: "Role" }));
    await user.click(screen.getByRole("option", { name: /Store Manager/ }));
    expect(picked).toEqual(["3"]);
  });
});
