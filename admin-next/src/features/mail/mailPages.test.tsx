import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { CustomMailPage } from "./CustomMailPage";
import { TemplateDialog } from "./TemplateDialog";

const api = vi.hoisted(() => ({
  fetchAllTemplates: vi.fn(),
  fetchPlaceholders: vi.fn(),
  fetchRecipients: vi.fn(),
  sendCustomMail: vi.fn(),
  saveTemplate: vi.fn(),
  fetchTemplates: vi.fn(),
  deleteTemplate: vi.fn(),
}));
vi.mock("./api", async (original) => ({ ...(await original<typeof import("./api")>()), ...api }));
vi.mock("@/shared/confirm/ConfirmProvider", () => ({
  useConfirm: () => vi.fn().mockResolvedValue(true),
  DELETE_CONFIRM: {},
}));
vi.mock("@/shared/layout/PageTitle", () => ({ PageTitle: () => null }));

const PLACEHOLDERS = [
  { id: 1, title: "Company Name", placeholder: "[business_name]" },
  { id: 2, title: "First Name", placeholder: "[first_name]" },
];
const PEOPLE = [
  { id: 5, first_name: "Asha", last_name: "Rao", email: "asha@example.com" },
  { id: 6, first_name: "Ben", last_name: "Lee", email: "ben@example.com" },
];

function wrap(ui: React.ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

// jsdom draws nothing, so it has no boxes; the editor asks for them when it scrolls a new insertion into view
beforeAll(() => {
  const none = () => [] as unknown as DOMRectList;
  Element.prototype.getClientRects = none;
  Range.prototype.getClientRects = none;
  const box = () =>
    ({ x: 0, y: 0, top: 0, left: 0, right: 0, bottom: 0, width: 0, height: 0 }) as DOMRect;
  Range.prototype.getBoundingClientRect = box;
});

beforeEach(() => {
  vi.clearAllMocks();
  api.fetchAllTemplates.mockResolvedValue([
    {
      id: 9,
      title: "Share Your Thoughts",
      subject: "We Value Your Feedback",
      body: "<p>Hi</p>",
      footer: "<p>Bye</p>",
    },
  ]);
  api.fetchPlaceholders.mockResolvedValue(PLACEHOLDERS);
  api.fetchRecipients.mockResolvedValue(PEOPLE);
});

describe("the Placeholder Field select above the body", () => {
  it("is in the template form, lists the fields, and the form is named as it was", async () => {
    wrap(<TemplateDialog open template={null} onClose={() => {}} />);
    expect(await screen.findByText("Create Custom Mail Template")).toBeInTheDocument();
    const select = await screen.findByRole("combobox", { name: "Placeholder Field" });
    await waitFor(() => expect(api.fetchPlaceholders).toHaveBeenCalled());
    fireEvent.click(select);
    const list = await screen.findByRole("listbox", { name: "Placeholder Field" });
    expect(
      within(list)
        .getAllByRole("option")
        .map((o) => o.textContent),
    ).toEqual(["Company Name", "First Name"]);
    expect(screen.getByRole("button", { name: "Save" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cancel" })).toBeInTheDocument();
  });

  it("is still there when the list of fields is empty, so it can never just vanish", async () => {
    api.fetchPlaceholders.mockResolvedValue([]);
    wrap(<TemplateDialog open template={null} onClose={() => {}} />);
    expect(await screen.findByRole("combobox", { name: "Placeholder Field" })).toBeInTheDocument();
  });

  it("puts the chosen field into the body, keeps showing it, and can insert it again", async () => {
    wrap(<CustomMailPage />);
    const pick = async (name: string) => {
      fireEvent.click(await screen.findByRole("combobox", { name: "Placeholder Field" }));
      fireEvent.click(await screen.findByRole("option", { name }));
    };
    await waitFor(() => expect(api.fetchPlaceholders).toHaveBeenCalled());
    await pick("First Name");
    const body = screen.getByRole("textbox", { name: "Body" });
    await waitFor(() => expect(body).toHaveTextContent("[first_name]"));
    expect(screen.getByRole("combobox", { name: "Placeholder Field" })).toHaveTextContent(
      "First Name",
    );
    await pick("First Name");
    await waitFor(() => expect(body).toHaveTextContent("[first_name][first_name]"));
  });
});

describe("Custom Mails", () => {
  it("has the fields in the old order: To, Selected Users, Custom Template, Subject, Body (with Placeholder Field), Footer", async () => {
    wrap(<CustomMailPage />);
    await screen.findByRole("combobox", { name: "Placeholder Field" });
    const text = document.body.textContent ?? "";
    const at = [
      "To",
      "Selected Users:",
      "Custom Template",
      "Subject",
      "Body",
      "Placeholder Field",
      "Footer",
    ].map((t) => text.indexOf(t));
    expect(at.every((i) => i >= 0)).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
    expect(screen.getByText("No users selected")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Send" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cancel" })).toBeInTheDocument();
  });

  it("lists the chosen users, counts them on the send button, and Cancel clears them", async () => {
    wrap(<CustomMailPage />);
    await screen.findByRole("combobox", { name: "Placeholder Field" });
    const choose = async (name: RegExp) => {
      fireEvent.click(screen.getByRole("combobox", { name: "Add a recipient" }));
      fireEvent.click(await screen.findByRole("option", { name }));
    };
    await choose(/Asha Rao/);
    await choose(/Ben Lee/);
    expect(screen.queryByText("No users selected")).toBeNull();
    expect(screen.getByRole("button", { name: "Remove Asha Rao" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Send to 2 Users" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Remove Ben Lee" }));
    expect(screen.getByRole("button", { name: "Send to 1 User" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.getByText("No users selected")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Send" })).toBeInTheDocument();
  });

  it("says Broadcast to All once All Users is chosen", async () => {
    wrap(<CustomMailPage />);
    await screen.findByRole("combobox", { name: "Placeholder Field" });
    fireEvent.click(screen.getByRole("combobox", { name: "Add a recipient" }));
    fireEvent.click(await screen.findByRole("option", { name: /All Users/ }));
    expect(screen.getByRole("button", { name: "Broadcast to All" })).toBeInTheDocument();
  });

  it("fills subject and body from the Custom Template picked, and the picker can be cleared", async () => {
    wrap(<CustomMailPage />);
    await screen.findByRole("combobox", { name: "Placeholder Field" });
    fireEvent.click(screen.getByRole("combobox", { name: "Custom Template" }));
    fireEvent.click(await screen.findByRole("option", { name: "Share Your Thoughts" }));
    await waitFor(() =>
      expect(screen.getByPlaceholderText("Enter Subject")).toHaveValue("We Value Your Feedback"),
    );
    fireEvent.click(screen.getByRole("button", { name: "Clear selection" }));
    expect(screen.getByRole("combobox", { name: "Custom Template" })).toHaveTextContent(
      "Select Title",
    );
  });
});
