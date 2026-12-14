import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { VendorsListPage } from "./VendorsListPage";
import type { Vendor } from "./types";

const vendor = { id: 4, first_name: "Prince", last_name: "Mishra", status: 1 } as unknown as Vendor;
const setStatus = (status: number) => ((vendor as { status: number }).status = status);

vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));
vi.mock("@/core/auth", () => ({
  Can: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));
vi.mock("./useVendorActions", () => ({
  useVendorActions: () => ({
    busy: false,
    dialog: null,
    approve: vi.fn(),
    disapprove: vi.fn(),
    askMore: vi.fn(),
  }),
}));
// The menu is a Radix popup; show its items in place so the test reads the labels.
vi.mock("@/shared/ui/DropdownMenu", () => ({
  DropdownMenu: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DropdownMenuTrigger: ({ children }: { children: React.ReactNode }) => <button>{children}</button>,
  DropdownMenuContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DropdownMenuItem: ({ children }: { children: React.ReactNode }) => (
    <div role="menuitem">{children}</div>
  ),
}));
// One table row per vendor with the real columns, without the list's network and URL plumbing.
vi.mock("@/shared/list/ServerListTable", () => ({
  ServerListTable: ({
    columns,
  }: {
    columns: { key: string; header: string; cell?: (v: Vendor) => React.ReactNode }[];
  }) => (
    <table>
      <thead>
        <tr>
          {columns.map((c) => (
            <th key={c.key}>{c.header}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        <tr>
          {columns.map((c) => (
            <td key={c.key}>{c.cell?.(vendor)}</td>
          ))}
        </tr>
      </tbody>
    </table>
  ),
}));

describe("VendorsListPage", () => {
  it("names the person column User Name, as the client asked", () => {
    render(<VendorsListPage />);
    expect(screen.getByRole("columnheader", { name: "User Name" })).toBeInTheDocument();
    expect(screen.queryByRole("columnheader", { name: "Vendor Name" })).toBeNull();
    expect(screen.getByText("Prince Mishra")).toBeInTheDocument();
  });

  it("calls the refuse action Deny, not Disapprove", () => {
    render(<VendorsListPage />);
    const items = screen.getAllByRole("menuitem").map((i) => i.textContent?.trim());
    expect(items).toContain("Deny");
    expect(items).not.toContain("Disapprove");
    expect(within(screen.getAllByRole("menuitem")[2]).getByText("Deny")).toBeInTheDocument();
  });

  it("calls a refused vendor Denied in the Status column, never Disapproved", () => {
    setStatus(3);
    render(<VendorsListPage />);
    expect(screen.getByText("Denied")).toBeInTheDocument();
    expect(screen.queryByText(/disapprov/i)).toBeNull();
    setStatus(1);
  });
});
