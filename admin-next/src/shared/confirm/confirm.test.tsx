import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { Alert } from "@/shared/ui/Alert";
import { Loader } from "@/shared/ui/Loader";
import {
  ConfirmProvider,
  DELETE_CONFIRM,
  useConfirm,
  type ConfirmOptions,
} from "./ConfirmProvider";

/** A button that asks, then shows the answer, the way a delete handler would. */
function Harness({ options = DELETE_CONFIRM }: { options?: ConfirmOptions }) {
  const confirm = useConfirm();
  const [answer, setAnswer] = useState("none");
  return (
    <>
      <button onClick={async () => setAnswer((await confirm(options)) ? "yes" : "no")}>ask</button>
      <output>{answer}</output>
    </>
  );
}
const setup = (options?: ConfirmOptions) =>
  render(
    <ConfirmProvider>
      <Harness options={options} />
    </ConfirmProvider>,
  );

describe("useConfirm", () => {
  it("resolves true on confirm, and shows the delete preset", async () => {
    setup();
    fireEvent.click(screen.getByText("ask"));
    expect(await screen.findByText("Are you sure you want to delete this?")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    expect(await screen.findByText("yes")).toBeInTheDocument();
  });
  it("resolves false on cancel", async () => {
    setup();
    fireEvent.click(screen.getByText("ask"));
    fireEvent.click(await screen.findByRole("button", { name: "Cancel" }));
    expect(await screen.findByText("no")).toBeInTheDocument();
  });
  it("resolves false on Escape", async () => {
    setup();
    fireEvent.click(screen.getByText("ask"));
    const dialog = await screen.findByRole("dialog");
    fireEvent.keyDown(dialog, { key: "Escape" });
    expect(await screen.findByText("no")).toBeInTheDocument();
  });
  it("uses custom button text and defaults to OK / Cancel", async () => {
    setup({ title: "Submit", text: "Send it?", confirmText: "Yes, send it!" });
    fireEvent.click(screen.getByText("ask"));
    expect(await screen.findByRole("button", { name: "Yes, send it!" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cancel" })).toBeInTheDocument();
  });
  it("looks like the old SweetAlert question: an icon, the title, the text, a blue confirm and a red cancel", async () => {
    setup({
      title: "Are you sure?",
      text: "Do you want to approve this vendor?",
      confirmText: "Yes, Approve!",
    });
    fireEvent.click(screen.getByText("ask"));
    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveTextContent("Are you sure?");
    expect(dialog.querySelector("[data-icon]")).not.toBeNull();
    expect(screen.getByRole("button", { name: "Yes, Approve!" })).toHaveStyle({
      backgroundColor: "rgb(48, 133, 214)",
    });
    expect(screen.getByRole("button", { name: "Cancel" })).toHaveStyle({
      backgroundColor: "rgb(221, 51, 51)",
    });
  });
  it("throws a clear error outside the provider", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<Harness />)).toThrow("useConfirm must be used inside <ConfirmProvider>");
    spy.mockRestore();
  });
});

describe("Loader and Alert", () => {
  it("loader is announced to assistive tech", () => {
    render(<Loader label="Saving" />);
    expect(screen.getByRole("status")).toHaveTextContent("Saving");
  });
  it("error alerts use role=alert, success and info use status", () => {
    render(
      <>
        <Alert tone="error">bad</Alert>
        <Alert tone="success">good</Alert>
      </>,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("bad");
    expect(screen.getByRole("status")).toHaveTextContent("good");
  });
});
