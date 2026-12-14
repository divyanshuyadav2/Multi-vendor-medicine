import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { StoreDocumentFile } from "../types";
import { shownFileName, SINGLE_ACCEPT, SingleDocumentInput } from "./StoreDocumentsField";

const upload = vi.fn();
const remove = vi.fn();
vi.mock("./storeFormApi", () => ({
  uploadStoreDocument: (...a: unknown[]) => upload(...a),
  deleteStoreDocument: (...a: unknown[]) => remove(...a),
}));
vi.mock("@/shared/confirm/ConfirmProvider", () => ({ useConfirm: () => async () => true }));
vi.mock("@/shared/notify/notifier", () => ({ notify: { toast: { error: vi.fn() } } }));

const doc = (id: number, name: string): StoreDocumentFile =>
  ({ id, image_name: name, url: `http://x/${name}`, position: 1 }) as StoreDocumentFile;
const png = (name = "id.png") => new File(["x"], name, { type: "image/png" });

beforeEach(() => {
  upload.mockReset();
  remove.mockReset();
});

describe("the store document box", () => {
  it("is one box with the file name and a round arrow button, with the file types in the label", () => {
    render(<SingleDocumentInput kind="Aadhar" incrementId="1" files={[]} onChange={vi.fn()} />);
    expect(
      screen.getByText(/\*\.png, \*\.tiff, \*\.tif, \*\.jpg, \*\.jpeg, and \*\.pdf/),
    ).toBeInTheDocument();
    expect(screen.getByText("Choose file")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Choose store document" })).toBeInTheDocument();
    expect(screen.queryByText("Upload")).not.toBeInTheDocument();
  });

  it("shows the name of the uploaded file without the server's code", () => {
    expect(shownFileName("053aabe9_Screenshot 1.png")).toBe("Screenshot 1.png");
    render(
      <SingleDocumentInput
        kind="Aadhar"
        incrementId="1"
        files={[doc(5, "053aabe9_Screenshot 1.png")]}
        onChange={vi.fn()}
      />,
    );
    expect(screen.getByText("Screenshot 1.png")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "View file" })).toHaveAttribute(
      "href",
      "http://x/053aabe9_Screenshot 1.png",
    );
  });

  it("uploads the chosen file as the only one", async () => {
    upload.mockResolvedValue(doc(7, "aaaaaaaa_id.png"));
    const onChange = vi.fn();
    render(<SingleDocumentInput kind="Aadhar" incrementId="9" files={[]} onChange={onChange} />);
    fireEvent.change(screen.getByLabelText("Store Document", { selector: "input" }), {
      target: { files: [png()] },
    });
    await waitFor(() => expect(onChange).toHaveBeenCalledWith([doc(7, "aaaaaaaa_id.png")]));
    expect(upload).toHaveBeenCalledWith(expect.any(File), "9", "Aadhar");
    expect(remove).not.toHaveBeenCalled();
  });

  it("replaces the old file: uploads the new one, then removes the old", async () => {
    upload.mockResolvedValue(doc(8, "bbbbbbbb_new.png"));
    remove.mockResolvedValue({});
    const onChange = vi.fn();
    render(
      <SingleDocumentInput
        kind="Aadhar"
        incrementId="9"
        files={[doc(5, "old.png")]}
        onChange={onChange}
      />,
    );
    fireEvent.change(screen.getByLabelText("Store Document", { selector: "input" }), {
      target: { files: [png("new.png")] },
    });
    await waitFor(() => expect(remove).toHaveBeenCalledWith(5));
    expect(onChange).toHaveBeenCalledWith([doc(8, "bbbbbbbb_new.png")]);
  });

  it("keeps the old file when the upload fails", async () => {
    upload.mockRejectedValue(new Error("no"));
    const onChange = vi.fn();
    render(
      <SingleDocumentInput
        kind="Aadhar"
        incrementId="9"
        files={[doc(5, "old.png")]}
        onChange={onChange}
      />,
    );
    fireEvent.change(screen.getByLabelText("Store Document", { selector: "input" }), {
      target: { files: [png("new.png")] },
    });
    await waitFor(() => expect(upload).toHaveBeenCalled());
    expect(onChange).not.toHaveBeenCalled();
    expect(remove).not.toHaveBeenCalled();
  });

  it("cannot be used until the document type is chosen", () => {
    render(<SingleDocumentInput kind="" disabled incrementId="1" files={[]} onChange={vi.fn()} />);
    expect(screen.getByRole("button", { name: "Choose store document" })).toBeDisabled();
    expect(screen.getByText("Choose file").closest("button")).toBeDisabled();
  });
});

describe("the formats the picker offers", () => {
  it("are the ones the label lists, and not Word", () => {
    expect(SINGLE_ACCEPT.split(",").sort()).toEqual([
      ".jpeg",
      ".jpg",
      ".pdf",
      ".png",
      ".tif",
      ".tiff",
    ]);
  });
});
