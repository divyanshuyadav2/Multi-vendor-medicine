import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { useSessionStore } from "@/core/auth";
import { ChatMenuItem } from "./ChatMenuItem";
import { useChatWindow } from "./liveStore";

const person = (user_type: string, permissions: object[] = []) =>
  ({ user_id: 1, user_type, permissions }) as never;

beforeEach(() => useChatWindow.setState({ open: false }));

describe("the Chat row of the side menu", () => {
  it("opens the chat window for an admin", async () => {
    useSessionStore.setState({ user: person("admin") });
    render(
      <ul>
        <ChatMenuItem />
      </ul>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Chat" }));
    expect(useChatWindow.getState().open).toBe(true);
  });

  it("is there for a vendor, and for a staff member whose role allows chat", () => {
    useSessionStore.setState({ user: person("vendor") });
    const { rerender } = render(
      <ul>
        <ChatMenuItem />
      </ul>,
    );
    expect(screen.getByRole("button", { name: "Chat" })).toBeInTheDocument();
    useSessionStore.setState({
      user: person("staff", [
        { name: "Chat", is_checked: true, permission: [{ name: "VIEW", is_checked: true }] },
      ]),
    });
    rerender(
      <ul>
        <ChatMenuItem />
      </ul>,
    );
    expect(screen.getByRole("button", { name: "Chat" })).toBeInTheDocument();
  });

  it("is hidden from a staff member whose role does not allow chat", () => {
    useSessionStore.setState({ user: person("staff") });
    render(
      <ul>
        <ChatMenuItem />
      </ul>,
    );
    expect(screen.queryByRole("button", { name: "Chat" })).not.toBeInTheDocument();
  });
});
