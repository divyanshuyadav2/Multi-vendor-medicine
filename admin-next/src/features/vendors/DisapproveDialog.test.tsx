import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { DisapproveDialog } from "./DisapproveDialog";

vi.mock("./api", async (original) => ({
  ...(await original<typeof import("./api")>()),
  fetchVendorComments: () => Promise.resolve([]),
}));

describe("the window that asks before a vendor is refused", () => {
  it("says Deny everywhere, not Disapprove", async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={client}>
        <DisapproveDialog
          vendor={{ id: 4, first_name: "Prince", last_name: "Mishra", email: "p@example.com" }}
          onConfirm={() => {}}
          onClose={() => {}}
        />
      </QueryClientProvider>,
    );
    expect(await screen.findByText("Deny vendor")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Yes, Deny!" })).toBeInTheDocument();
    expect(screen.queryByText(/disapprov/i)).toBeNull();
  });
});
