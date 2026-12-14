import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { AlertHost } from "./AlertHost";
import { useAlertStore } from "./alertStore";
import { notify } from "./notifier";

beforeEach(() => useAlertStore.setState({ queue: [] }));

describe("the result pop-up (SweetAlert)", () => {
  it("shows nothing until something is said", () => {
    render(<AlertHost />);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("shows a success as a title, the message and an OK button, and closes on OK", () => {
    render(<AlertHost />);
    act(() => notify.success("Vendor status updated successfully."));
    const popup = screen.getByRole("dialog");
    expect(popup).toHaveTextContent("Success!");
    expect(popup).toHaveTextContent("Vendor status updated successfully.");
    expect(popup.querySelector("[data-icon='success']")).not.toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "OK" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("shows an error with the red cross, and the other kinds with their own icon", () => {
    render(<AlertHost />);
    act(() => notify.error(new Error("Please select category")));
    const popup = screen.getByRole("dialog");
    expect(popup).toHaveTextContent("Error!");
    expect(popup).toHaveTextContent("Please select category");
    expect(popup.querySelector("[data-icon='error']")).not.toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "OK" }));
    act(() => notify.info("Comment status update was cancelled.", "Cancelled"));
    expect(screen.getByRole("dialog")).toHaveTextContent("Cancelled");
    expect(screen.getByRole("dialog").querySelector("[data-icon='info']")).not.toBeNull();
  });

  it("shows several one after the other, each waiting for its OK", () => {
    render(<AlertHost />);
    act(() => {
      notify.error("first problem");
      notify.error("second problem");
    });
    expect(screen.getByRole("dialog")).toHaveTextContent("first problem");
    fireEvent.click(screen.getByRole("button", { name: "OK" }));
    expect(screen.getByRole("dialog")).toHaveTextContent("second problem");
    fireEvent.click(screen.getByRole("button", { name: "OK" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("closes on Escape too, as SweetAlert does", () => {
    render(<AlertHost />);
    act(() => notify.success("Saved"));
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("does not raise a pop-up for the corner messages", () => {
    render(<AlertHost />);
    act(() => notify.toast.success("Order ID copied"));
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
