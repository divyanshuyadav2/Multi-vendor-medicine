import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ContactList } from "./ContactList";
import { ConversationView } from "./ConversationView";
import type { ChatMessage, Contact, MessagePage } from "./types";

const api = vi.hoisted(() => ({
  fetchContacts: vi.fn(),
  fetchInbox: vi.fn(),
  fetchMessages: vi.fn(),
  startConversation: vi.fn(),
  sendMessage: vi.fn(),
  markSeen: vi.fn(),
}));
vi.mock("./api", async (original) => ({ ...(await original<typeof import("./api")>()), ...api }));
const session = vi.hoisted(() => ({ user_type: "vendor" }));
vi.mock("@/core/auth", () => ({
  useSessionStore: (select: (s: { user: { user_type: string } }) => unknown) =>
    select({ user: { user_type: session.user_type } }),
}));
const notify = vi.hoisted(() => ({ toast: { error: vi.fn() } }));
vi.mock("@/shared/notify/notifier", () => ({ notify }));

const person = (over: Partial<Contact> = {}): Contact => ({
  id: 7,
  name: "Harsh Tyagi",
  email: "h@example.com",
  user_type: "admin",
  vendor_name: null,
  conversation_id: null,
  unread_count: 0,
  last_message_at: null,
  ...over,
});
const msg = (id: number, over: Partial<ChatMessage> = {}): ChatMessage => ({
  id,
  conversation_id: 5,
  sender_id: 7,
  sender_name: "Harsh Tyagi",
  sender_user_type: "admin",
  body: `message ${id}`,
  subject: "Orders",
  read_at: null,
  created_at: "2026-12-02 10:30:00",
  is_me: false,
  ...over,
});
const page = (
  records: ChatMessage[],
  over: Partial<MessagePage["conversation"]> = {},
): MessagePage => ({
  conversation: { id: 5, subject: "Orders", status: "open", can_write: true, ...over },
  records,
  has_more: false,
});

function wrap(ui: React.ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

beforeEach(() => {
  Object.values(api).forEach((f) => f.mockReset());
  notify.toast.error.mockReset();
  session.user_type = "vendor";
  api.markSeen.mockResolvedValue({ status: true });
});

describe("chat: the people list", () => {
  it("shows each person with their kind, their unread count and, for staff, their vendor", async () => {
    api.fetchContacts.mockResolvedValue({
      total: 2,
      records: [
        person({ unread_count: 3, conversation_id: 5, last_message_at: "2026-12-02 10:30:00" }),
        person({
          id: 8,
          name: "Sam Q",
          user_type: "staff",
          vendor_name: "Acme",
          email: "s@example.com",
        }),
      ],
    });
    wrap(<ContactList onPick={vi.fn()} />);
    await screen.findByText("Harsh Tyagi");
    expect(screen.getByLabelText("3 unread")).toHaveTextContent("3");
    expect(screen.getByText("Admin")).toBeInTheDocument();
    expect(screen.getByText("Staff")).toBeInTheDocument();
    expect(screen.getByText(/Vendor: Acme/)).toBeInTheDocument();
  });

  it("lists each person as in the old chat: name over email on the left, the kind as a blue uppercase pill on the right", async () => {
    api.fetchContacts.mockResolvedValue({
      total: 1,
      records: [
        person({ name: "Vibhor Tyagi", user_type: "vendor", email: "supplier@yopmail.com" }),
      ],
    });
    wrap(<ContactList onPick={vi.fn()} />);
    const row = (await screen.findByText("Vibhor Tyagi")).closest("button")!;
    const name = within(row).getByText("Vibhor Tyagi");
    const email = within(row).getByText("supplier@yopmail.com");
    expect(name.compareDocumentPosition(email) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    const pill = within(row).getByText("Vendor");
    expect(pill.className).toContain("bg-primary");
    expect(pill.className).toContain("uppercase");
    expect(row.querySelector("img")).toBeNull(); // no avatar, as in the old list
    expect(screen.getByPlaceholderText("Search...")).toBeInTheDocument();
  });

  it("says when only the first people are shown, and passes the person picked", async () => {
    api.fetchContacts.mockResolvedValue({ total: 250, records: [person()] });
    const onPick = vi.fn();
    wrap(<ContactList onPick={onPick} />);
    fireEvent.click(await screen.findByText("Harsh Tyagi"));
    expect(onPick).toHaveBeenCalledWith(expect.objectContaining({ id: 7 }));
    expect(screen.getByText(/Showing the first 1 of 250 people/)).toBeInTheDocument();
  });

  it("searches after a short pause with the words typed, and says when nobody matches", async () => {
    api.fetchContacts.mockResolvedValue({ total: 0, records: [] });
    wrap(<ContactList onPick={vi.fn()} />);
    await screen.findByText("No users found");
    fireEvent.change(screen.getByLabelText("Search people"), { target: { value: " harsh " } });
    await waitFor(() =>
      expect(api.fetchContacts).toHaveBeenLastCalledWith("harsh", expect.anything()),
    );
  });

  it("offers to try again when the list cannot be loaded", async () => {
    api.fetchContacts
      .mockRejectedValueOnce(new Error("down"))
      .mockResolvedValue({ total: 1, records: [person()] });
    wrap(<ContactList onPick={vi.fn()} />);
    fireEvent.click(await screen.findByRole("button", { name: "Try again" }));
    await screen.findByText("Harsh Tyagi");
  });
});

describe("chat: a conversation", () => {
  it("starts a new conversation: a subject is needed first, then the message is sent to that person", async () => {
    api.startConversation.mockResolvedValue({
      status: true,
      conversation_id: 5,
      record: msg(1, { is_me: true, body: "Hello admin" }),
    });
    wrap(<ConversationView contact={person()} />);
    expect(screen.getByText("No conversation yet. Start chatting!")).toBeInTheDocument();
    const send = screen.getByRole("button", { name: "Send message" });
    fireEvent.change(screen.getByRole("textbox", { name: "Message" }), {
      target: { value: "Hello admin" },
    });
    expect(send).toBeDisabled(); // no subject yet
    fireEvent.change(screen.getByRole("textbox", { name: "Subject" }), {
      target: { value: "Orders" },
    });
    expect(send).toBeEnabled();
    fireEvent.click(send);
    await screen.findByText("Hello admin");
    expect(api.startConversation).toHaveBeenCalledWith({
      userId: 7,
      subject: "Orders",
      message: "Hello admin",
    });
    expect(screen.getByRole("textbox", { name: "Subject" })).toHaveAttribute(
      "placeholder",
      "Subject (optional)",
    );
    expect((screen.getByRole("textbox", { name: "Message" }) as HTMLTextAreaElement).value).toBe(
      "",
    ); // cleared
  });

  it("shows the earlier messages under their subject, marks the other person's as read and reuses the subject", async () => {
    api.fetchMessages.mockResolvedValue(
      page([msg(1), msg(2, { is_me: true, sender_id: 1, body: "my reply" })]),
    );
    api.sendMessage.mockResolvedValue({
      status: true,
      record: msg(3, { is_me: true, body: "next" }),
    });
    wrap(<ConversationView contact={person({ conversation_id: 5 })} />);
    await screen.findByText("message 1");
    expect(screen.getAllByText("Orders")).toHaveLength(1); // one heading for messages with the same subject
    await waitFor(() => expect(api.markSeen).toHaveBeenCalledWith(5));
    const send = screen.getByRole("button", { name: "Send message" });
    fireEvent.change(screen.getByRole("textbox", { name: "Message" }), {
      target: { value: "next" },
    });
    expect(send).toBeEnabled(); // the conversation already has a subject
    fireEvent.click(send);
    await waitFor(() =>
      expect(api.sendMessage).toHaveBeenCalledWith(5, {
        message: "next",
        subject: undefined,
        done: undefined,
      }),
    );
    await screen.findByText("next");
  });

  it("does not let a person who only oversees the conversation write, and says why", async () => {
    api.fetchMessages.mockResolvedValue(
      page([msg(1)], { can_write: false, write_problem: "You cannot write in this conversation." }),
    );
    wrap(<ConversationView contact={person({ conversation_id: 5 })} />);
    await screen.findByText("message 1");
    expect(screen.getByText("You cannot write in this conversation.")).toBeInTheDocument();
    expect(screen.queryByRole("textbox", { name: "Message" })).toBeNull();
    expect(api.markSeen).not.toHaveBeenCalled(); // reading someone else's chat does not mark it read
  });

  it("offers 'Mark as done' to admins only and sends it with the reply", async () => {
    api.fetchMessages.mockResolvedValue(page([msg(1)]));
    api.sendMessage.mockResolvedValue({ status: true, record: msg(2, { is_me: true }) });
    const view = wrap(<ConversationView contact={person({ conversation_id: 5 })} />);
    await screen.findByText("message 1");
    expect(screen.queryByLabelText("Mark as done")).toBeNull(); // a vendor cannot close a request
    view.unmount();

    session.user_type = "admin";
    wrap(<ConversationView contact={person({ conversation_id: 5 })} />);
    await screen.findByText("message 1");
    fireEvent.click(screen.getByLabelText("Mark as done"));
    fireEvent.change(screen.getByRole("textbox", { name: "Message" }), {
      target: { value: "Fixed" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send message" }));
    await waitFor(() =>
      expect(api.sendMessage).toHaveBeenCalledWith(5, {
        message: "Fixed",
        subject: undefined,
        done: true,
      }),
    );
  });

  it("tells the person when the server refuses the message and keeps what they typed", async () => {
    api.fetchMessages.mockResolvedValue(page([msg(1)]));
    api.sendMessage.mockResolvedValue({
      status: false,
      message: "You are sending messages too fast.",
    });
    wrap(<ConversationView contact={person({ conversation_id: 5 })} />);
    await screen.findByText("message 1");
    fireEvent.change(screen.getByRole("textbox", { name: "Message" }), {
      target: { value: "spam" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send message" }));
    await waitFor(() => expect(notify.toast.error).toHaveBeenCalled());
    expect((screen.getByRole("textbox", { name: "Message" }) as HTMLTextAreaElement).value).toBe(
      "spam",
    );
  });

  it("says so when the request was marked as done", async () => {
    api.fetchMessages.mockResolvedValue(page([msg(1)], { status: "done" }));
    wrap(<ConversationView contact={person({ conversation_id: 5 })} />);
    await screen.findByText(/Marked as done/);
  });
});

describe("a vendor reading the chats between their staff and the admins", () => {
  it("lists them with both names and opens one without a box to write in", async () => {
    session.user_type = "vendor";
    const { StaffChats } = await import("./StaffChats");
    const item = {
      id: 5,
      subject: "Orders",
      status: "open" as const,
      vendor_id: 1,
      admin_id: 2,
      staff_id: 3,
      admin_name: "Harsh Tyagi",
      staff_name: "Sam Q",
      last_message_body: "hello",
      last_message_at: "2026-12-02 10:30:00",
      unread_count: 0,
    };
    api.fetchInbox.mockResolvedValue([item, { ...item, id: 6, admin_id: null, admin_name: null }]);
    const onPick = vi.fn();
    wrap(<StaffChats onPick={onPick} />);
    fireEvent.click(await screen.findByRole("button", { name: /Sam Q.*Harsh Tyagi/ }));
    expect(onPick).toHaveBeenCalledWith(item);
    expect(screen.getAllByRole("listitem")).toHaveLength(1); // the vendor's own chat with staff is not in this list
    api.fetchMessages.mockResolvedValue(
      page([msg(1)], { can_write: false, write_problem: "You cannot write in this conversation." }),
    );
    wrap(<ConversationView contact={person({ conversation_id: 5 })} />);
    expect(await screen.findByText("You cannot write in this conversation.")).toBeInTheDocument();
    expect(screen.queryByRole("textbox", { name: "Message" })).toBeNull();
  });
});

describe("what a message may contain", () => {
  it("shows HTML typed into a message as plain text, never as markup", async () => {
    session.user_type = "vendor";
    api.fetchMessages.mockResolvedValue(
      page([msg(1, { body: '<img src=x onerror="alert(1)"><script>alert(2)</script>' })]),
    );
    const { container } = wrap(<ConversationView contact={person({ conversation_id: 5 })} />);
    expect(await screen.findByText(/<script>alert\(2\)<\/script>/)).toBeInTheDocument();
    expect(container.querySelector("script, img[onerror]")).toBeNull();
  });
});
