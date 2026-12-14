import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { VendorReviewPage } from "./VendorReviewPage";
import type { VendorApplication, VendorStatus } from "../types";

const state = vi.hoisted(() => ({
  canEdit: true,
  status: 1 as number,
  comments: [] as {
    id: number;
    comment: string;
    status: string;
    created_at: string;
    commented_by: { first_name: string; last_name: string };
  }[],
}));
const actions = vi.hoisted(() => ({
  busy: false,
  dialog: null,
  approve: vi.fn(),
  disapprove: vi.fn(),
  askMore: vi.fn(),
  requestMore: vi.fn(),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));
vi.mock("@/core/auth", () => ({ usePermission: () => state.canEdit }));
vi.mock("@/shared/confirm/ConfirmProvider", () => ({ useConfirm: () => vi.fn() }));
vi.mock("../useVendorActions", () => ({ useVendorActions: () => actions }));
vi.mock("../api", async (original) => ({
  ...(await original<typeof import("../api")>()),
  fetchVendorApplication: () =>
    Promise.resolve({
      user: {
        id: 7,
        first_name: "Prince",
        last_name: "Mishra",
        email: "p@example.com",
        status: state.status as VendorStatus,
        country_id: 1,
        created_at: null,
      },
      business: null,
      bank: null,
      tax: null,
      verification: null,
      documents: [],
      comments: {
        business_details: state.comments,
        bank_details: [],
        tax_details: [],
        verification_details: [],
      },
    } satisfies VendorApplication),
}));

function page() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <VendorReviewPage vendorId={7} />
    </QueryClientProvider>,
  );
}

describe("VendorReviewPage, the Application Review panel", () => {
  beforeEach(() => {
    state.canEdit = true;
    state.status = 1;
    state.comments = [];
    vi.clearAllMocks();
  });

  it("offers Approve, Deny and More Info, as the client's old screen did", async () => {
    page();
    expect(await screen.findByRole("heading", { name: "Application Review" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Add a New Comment" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add Comment" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Approve" }));
    expect(actions.approve).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole("button", { name: "Deny" }));
    expect(actions.disapprove).toHaveBeenCalledOnce();
    expect(screen.queryByRole("button", { name: "Disapprove" })).toBeNull();
    // nothing is waiting to be sent, so More Info is switched off
    expect(screen.getByRole("button", { name: "More Info" })).toBeDisabled();
  });

  it("hides the decision buttons that no longer apply", async () => {
    state.status = 2; // already approved
    page();
    await screen.findByRole("heading", { name: "Application Review" });
    expect(screen.queryByRole("button", { name: "Approve" })).toBeNull();
    expect(screen.getByRole("button", { name: "Deny" })).toBeInTheDocument();
  });

  it("shows no comment form and no decision to someone who may not edit", async () => {
    state.canEdit = false;
    page();
    await screen.findByRole("heading", { name: "Application Review" });
    for (const name of ["Add Comment", "Approve", "Deny", "More Info"]) {
      expect(screen.queryByRole("button", { name })).toBeNull();
    }
  });

  it("lists the comments first, each with its author, and the form for a new one last", async () => {
    const by = { first_name: "Harsh", last_name: "Tyagi" };
    state.comments = [
      {
        id: 1,
        comment: "first note",
        status: "0",
        created_at: "2026-03-12 06:52:21",
        commented_by: by,
      },
      {
        id: 2,
        comment: "second note",
        status: "1",
        created_at: "2026-03-13 08:00:00",
        commented_by: by,
      },
    ];
    page();
    const first = await screen.findByText("first note");
    const second = screen.getByText("second note");
    const form = screen.getByRole("heading", { name: "Add a New Comment" });
    expect(screen.getAllByText("Harsh Tyagi")).toHaveLength(2);
    expect(first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(second.compareDocumentPosition(form) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("lets the reviewer press Save Status on a comment whose status is still Mail Pending", async () => {
    state.comments = [
      {
        id: 1,
        comment: "pending note",
        status: "0",
        created_at: "2026-03-12 06:52:21",
        commented_by: { first_name: "Harsh", last_name: "Tyagi" },
      },
    ];
    page();
    await screen.findByText("pending note");
    expect(screen.getByRole("button", { name: "Save Status" })).toBeEnabled();
  });
});
