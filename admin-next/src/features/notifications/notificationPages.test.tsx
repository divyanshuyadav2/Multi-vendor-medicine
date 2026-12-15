import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useSessionStore, type SessionUser } from "@/core/auth";
import { ConfirmProvider } from "@/shared/confirm/ConfirmProvider";
import { SendNotificationPage } from "./SendNotificationPage";
import { SentNotificationsPage } from "./SentNotificationsPage";
import type { Broadcast } from "./types";

const api = vi.hoisted(() => ({
  fetchBroadcasts: vi.fn(),
  fetchBroadcastStores: vi.fn(),
  searchBroadcastCustomers: vi.fn(),
  sendBroadcast: vi.fn(),
  deleteBroadcast: vi.fn(),
}));
vi.mock("./api", async (original) => ({ ...(await original<typeof import("./api")>()), ...api }));
vi.mock("@/shared/layout/PageTitle", () => ({
  PageTitle: ({ title }: { title: string }) => <h1>{title}</h1>,
}));

const MODULE = "Notification Management";
function signIn(user_type: string, actions: string[] = []) {
  useSessionStore.setState({
    user: {
      user_id: 1,
      first_name: "A",
      last_name: "B",
      email: "a@example.com",
      country_id: 1,
      role: 1,
      user_type,
      permissions: [
        {
          name: MODULE,
          is_checked: true,
          permission: actions.map((name) => ({ name, is_checked: true })),
        },
      ],
    } as SessionUser,
  });
}

function wrap(ui: React.ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <ConfirmProvider>{ui}</ConfirmProvider>
    </QueryClientProvider>,
  );
}

const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(new RegExp(`^${label}`)), { target: { value } });
const fill = () => {
  type("Title", "Monsoon offer");
  type("Message", "Flat 10% off this week.");
};
const submit = () => fireEvent.click(screen.getByRole("button", { name: "Send Notification" }));
async function confirmDialog(question: string) {
  const dialog = await screen.findByRole("dialog");
  expect(within(dialog).getByText(question)).toBeInTheDocument();
  fireEvent.click(within(dialog).getByRole("button", { name: "Yes, send it" }));
}

beforeEach(() => {
  vi.clearAllMocks();
  useSessionStore.setState({ user: null });
  api.sendBroadcast.mockResolvedValue({
    status: true,
    message: "Notification sent.",
    recipient_count: 2,
    broadcast_id: 9,
  });
});

describe("Send Notification (admin)", () => {
  beforeEach(() => signIn("admin"));

  it("shows the validation messages and sends nothing when the form is empty", async () => {
    wrap(<SendNotificationPage />);
    submit();
    expect(await screen.findByText("Title is required")).toBeInTheDocument();
    expect(screen.getByText("Message is required")).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(api.sendBroadcast).not.toHaveBeenCalled();
  });

  it("counts the characters and refuses a title over 100", async () => {
    wrap(<SendNotificationPage />);
    type("Title", "a".repeat(101));
    type("Message", "Hello");
    expect(screen.getByText("101/100")).toBeInTheDocument();
    expect(screen.getByText("5/255")).toBeInTheDocument();
    submit();
    expect(await screen.findByText("Title can be at most 100 characters")).toBeInTheDocument();
    expect(api.sendBroadcast).not.toHaveBeenCalled();
  });

  it("sends to all customers after the confirm modal, then clears the form", async () => {
    wrap(<SendNotificationPage />);
    expect(screen.getByLabelText("All customers")).toBeChecked();
    fill();
    submit();
    await confirmDialog("Send to all customers?");
    await waitFor(() =>
      expect(api.sendBroadcast).toHaveBeenCalledWith({
        title: "Monsoon offer",
        message: "Flat 10% off this week.",
        audience: "all",
      }),
    );
    await waitFor(() => expect(screen.getByLabelText(/^Title/)).toHaveValue(""));
  });

  it("does not send when the confirm modal is cancelled", async () => {
    wrap(<SendNotificationPage />);
    fill();
    submit();
    fireEvent.click(await screen.findByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(api.sendBroadcast).not.toHaveBeenCalled();
  });

  it("needs at least one customer for Selected customers, then sends to the chosen ids", async () => {
    api.searchBroadcastCustomers.mockResolvedValue({
      records: [
        { id: 11, name: "Asha Rao", email: "asha@example.com", phone: "9800000001" },
        { id: 12, name: "Ravi Kumar", email: "ravi@example.com", phone: null },
        { id: 13, name: "Meena Iyer", email: null, phone: "9800000003" },
      ],
      total: 3,
    });
    wrap(<SendNotificationPage />);
    fireEvent.click(screen.getByLabelText("Selected customers"));
    fill();
    submit();
    expect(await screen.findByText("Select at least one customer")).toBeInTheDocument();
    expect(api.sendBroadcast).not.toHaveBeenCalled();

    // one character does not search
    const search = screen.getByLabelText("Search customers");
    fireEvent.change(search, { target: { value: "a" } });
    expect(screen.getByText("Type at least 2 characters to search.")).toBeInTheDocument();
    fireEvent.change(search, { target: { value: "ra" } });
    fireEvent.click(await screen.findByRole("button", { name: "Add Asha Rao" }));
    fireEvent.click(screen.getByRole("button", { name: "Add Ravi Kumar" }));
    fireEvent.click(screen.getByRole("button", { name: "Add Meena Iyer" }));
    expect(api.searchBroadcastCustomers).toHaveBeenCalledTimes(1);
    expect(api.searchBroadcastCustomers.mock.calls[0][0]).toBe("ra");

    // a chip can be removed again
    const chips = screen.getByRole("list", { name: "Selected customers" });
    fireEvent.click(within(chips).getByRole("button", { name: "Remove Meena Iyer" }));
    expect(within(chips).queryByText("Meena Iyer")).not.toBeInTheDocument();
    await waitFor(() =>
      expect(screen.queryByText("Select at least one customer")).not.toBeInTheDocument(),
    );

    submit();
    await confirmDialog("Send to 2 customers?");
    await waitFor(() =>
      expect(api.sendBroadcast).toHaveBeenCalledWith({
        title: "Monsoon offer",
        message: "Flat 10% off this week.",
        audience: "selected",
        customer_ids: [11, 12],
      }),
    );
  });
});

describe("Send Notification (sub admin, same as admin)", () => {
  beforeEach(() => signIn("sub_admin", ["VIEW", "ADD"]));

  it("chooses All / Selected customers, has no store dropdown and never loads stores", async () => {
    wrap(<SendNotificationPage />);
    expect(screen.getByLabelText("All customers")).toBeChecked();
    expect(screen.getByLabelText("Selected customers")).toBeInTheDocument();
    expect(screen.queryByLabelText(/^Store/)).not.toBeInTheDocument();
    expect(api.fetchBroadcastStores).not.toHaveBeenCalled();
    fill();
    submit();
    await confirmDialog("Send to all customers?");
    await waitFor(() =>
      expect(api.sendBroadcast).toHaveBeenCalledWith({
        title: "Monsoon offer",
        message: "Flat 10% off this week.",
        audience: "all",
      }),
    );
  });

  it("searches customers and sends to the chosen one", async () => {
    api.searchBroadcastCustomers.mockResolvedValue({
      records: [{ id: 21, name: "Kiran Shah", email: "kiran@example.com", phone: null }],
      total: 1,
    });
    wrap(<SendNotificationPage />);
    fireEvent.click(screen.getByLabelText("Selected customers"));
    fill();
    fireEvent.change(screen.getByLabelText("Search customers"), { target: { value: "ki" } });
    fireEvent.click(await screen.findByRole("button", { name: "Add Kiran Shah" }));
    submit();
    await confirmDialog("Send to 1 customer?");
    await waitFor(() =>
      expect(api.sendBroadcast).toHaveBeenCalledWith({
        title: "Monsoon offer",
        message: "Flat 10% off this week.",
        audience: "selected",
        customer_ids: [21],
      }),
    );
  });
});

describe("Send Notification (retailer)", () => {
  beforeEach(() => signIn("vendor", ["VIEW", "ADD"]));

  it("has no audience choice and sends to the followers of the chosen store", async () => {
    api.fetchBroadcastStores.mockResolvedValue([
      { store_id: 7, store_name: "Apollo Pharmacy", follower_count: 42 },
      { store_id: 8, store_name: "MedPlus", follower_count: 5 },
    ]);
    wrap(<SendNotificationPage />);
    const store = await screen.findByLabelText(/^Store/);
    expect(screen.queryByLabelText("All customers")).not.toBeInTheDocument();
    expect(within(store).getByText("Apollo Pharmacy (Followers: 42)")).toBeInTheDocument();

    fill();
    submit();
    expect(await screen.findByText("Store is required")).toBeInTheDocument();
    fireEvent.change(store, { target: { value: "7" } });
    expect(screen.getByText("Followers: 42")).toBeInTheDocument();
    submit();
    await confirmDialog("Send to followers of Apollo Pharmacy?");
    await waitFor(() =>
      expect(api.sendBroadcast).toHaveBeenCalledWith({
        title: "Monsoon offer",
        message: "Flat 10% off this week.",
        audience: "followers",
        store_id: 7,
      }),
    );
  });

  it("preselects the only store", async () => {
    api.fetchBroadcastStores.mockResolvedValue([
      { store_id: 7, store_name: "Apollo Pharmacy", follower_count: 42 },
    ]);
    wrap(<SendNotificationPage />);
    expect(await screen.findByLabelText(/^Store/)).toHaveValue("7");
    fill();
    submit();
    await confirmDialog("Send to followers of Apollo Pharmacy?");
    await waitFor(() =>
      expect(api.sendBroadcast).toHaveBeenCalledWith(expect.objectContaining({ store_id: 7 })),
    );
  });

  it("shows an empty state when the retailer has no store", async () => {
    api.fetchBroadcastStores.mockResolvedValue([]);
    wrap(<SendNotificationPage />);
    expect(
      await screen.findByText("You have no store to send notifications from."),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Send Notification" })).not.toBeInTheDocument();
  });

  it("shows an error state with a retry when the stores cannot be loaded", async () => {
    api.fetchBroadcastStores.mockRejectedValueOnce(new Error("down"));
    wrap(<SendNotificationPage />);
    expect(await screen.findByText("Could not load your stores.")).toBeInTheDocument();
    api.fetchBroadcastStores.mockResolvedValue([
      { store_id: 7, store_name: "Apollo Pharmacy", follower_count: 1 },
    ]);
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(await screen.findByLabelText(/^Store/)).toHaveValue("7");
  });
});

const row = (id: number, over: Partial<Broadcast> = {}): Broadcast => ({
  id,
  title: `Offer ${id}`,
  message: "<b>not bold</b>",
  audience: "followers",
  store_id: 7,
  store_name: "Apollo Pharmacy",
  recipient_count: 42,
  sender_name: "Retailer One",
  created_at: "2026-12-01T10:00:00Z",
  ...over,
});

describe("Sent Notifications", () => {
  it("lists the broadcasts as plain text", async () => {
    signIn("vendor", ["VIEW"]);
    api.fetchBroadcasts.mockResolvedValue({ records: [row(1)], total: 1 });
    wrap(<SentNotificationsPage />);
    expect(await screen.findByText("Offer 1")).toBeInTheDocument();
    expect(screen.getByText("<b>not bold</b>")).toBeInTheDocument(); // escaped, never HTML
    expect(document.querySelector("td b")).toBeNull();
    expect(screen.getByText("Store followers")).toBeInTheDocument();
    expect(screen.getByText("Apollo Pharmacy")).toBeInTheDocument();
    expect(screen.getByText("Retailer One")).toBeInTheDocument();
    expect(api.fetchBroadcasts).toHaveBeenCalledWith(1, 10, expect.anything());
    // no DELETE action: no delete button
    expect(screen.queryByRole("button", { name: "Delete Offer 1" })).not.toBeInTheDocument();
  });

  it("deletes after the confirm modal and loads the list again", async () => {
    signIn("vendor", ["VIEW", "DELETE"]);
    api.fetchBroadcasts
      .mockResolvedValueOnce({ records: [row(1), row(2)], total: 2 })
      .mockResolvedValue({ records: [row(2)], total: 1 });
    api.deleteBroadcast.mockResolvedValue({ status: true, message: "Deleted." });
    wrap(<SentNotificationsPage />);
    fireEvent.click(await screen.findByRole("button", { name: "Delete Offer 1" }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Delete" }));
    await waitFor(() => expect(api.deleteBroadcast).toHaveBeenCalledWith(1));
    await waitFor(() => expect(api.fetchBroadcasts).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(screen.queryByText("Offer 1")).not.toBeInTheDocument());
    expect(screen.getByText("Offer 2")).toBeInTheDocument();
  });

  it("shows the empty and the error states", async () => {
    signIn("admin");
    api.fetchBroadcasts.mockResolvedValueOnce({ records: [], total: 0 });
    const first = wrap(<SentNotificationsPage />);
    expect(await screen.findByText("No notifications have been sent yet.")).toBeInTheDocument();
    first.unmount();

    api.fetchBroadcasts.mockRejectedValueOnce(new Error("down"));
    wrap(<SentNotificationsPage />);
    expect(await screen.findByText("Could not load the sent notifications.")).toBeInTheDocument();
    api.fetchBroadcasts.mockResolvedValue({ records: [row(3)], total: 1 });
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(await screen.findByText("Offer 3")).toBeInTheDocument();
  });
});
