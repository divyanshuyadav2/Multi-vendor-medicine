import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { ApiError } from "@/core/api";
import { notify } from "@/shared/notify/notifier";
import { ImageUploader } from "./ImageUploader";
import { IMAGE_MESSAGES, validateImageFiles } from "./validateImages";

vi.mock("@/shared/notify/notifier", () => ({
  notify: {
    error: vi.fn(),
    success: vi.fn(),
    info: vi.fn(),
    toast: { error: vi.fn(), success: vi.fn(), info: vi.fn() },
  },
}));

const file = (name: string, type = "image/png", mb = 0.1) =>
  new File([new Uint8Array(Math.round(mb * 1024 * 1024))], name, { type });

describe("validateImageFiles (Angular rules)", () => {
  it("accepts png and jpeg under the size limit", () => {
    const r = validateImageFiles([file("a.png"), file("b.jpg", "image/jpeg")], { existing: 0 });
    expect(r.accepted).toHaveLength(2);
    expect(r.errors).toEqual([]);
  });
  it("rejects other types with Angular's message", () => {
    const r = validateImageFiles([file("a.gif", "image/gif"), file("b.pdf", "application/pdf")], {
      existing: 0,
    });
    expect(r.accepted).toHaveLength(0);
    expect(r.errors).toEqual([IMAGE_MESSAGES.type]);
  });
  it("rejects files over 5mb", () => {
    const r = validateImageFiles([file("big.png", "image/png", 5.5), file("ok.png")], {
      existing: 0,
    });
    expect(r.accepted.map((f) => f.name)).toEqual(["ok.png"]);
    expect(r.errors).toEqual(["Please Upload file less than 5mb"]);
  });
  it("trims to the limit and says so", () => {
    const files = [1, 2, 3, 4].map((n) => file(`${n}.png`));
    const r = validateImageFiles(files, { existing: 3, maxFiles: 5 });
    expect(r.accepted.map((f) => f.name)).toEqual(["1.png", "2.png"]);
    expect(r.errors).toEqual(["Only 5 images are allowed to upload"]);
  });
  it("accepts nothing when already full", () => {
    expect(validateImageFiles([file("a.png")], { existing: 5, maxFiles: 5 }).accepted).toHaveLength(
      0,
    );
  });
  it("honours a custom size limit", () => {
    expect(
      validateImageFiles([file("a.png", "image/png", 2.5)], { existing: 0, maxSizeMb: 2 }).errors,
    ).toEqual(["Please Upload file less than 2mb"]);
  });
});

function Harness({
  upload,
  initial = [],
  maxFiles,
}: {
  upload: (f: File) => Promise<string>;
  initial?: string[];
  maxFiles?: number;
}) {
  const [urls, setUrls] = useState<string[]>(initial);
  return (
    <>
      <ImageUploader value={urls} onChange={setUrls} upload={upload} maxFiles={maxFiles} />
      <output data-testid="urls">{urls.join(",")}</output>
    </>
  );
}
const urls = () => screen.getByTestId("urls").textContent;

describe("ImageUploader", () => {
  beforeEach(() => vi.clearAllMocks());

  it("uploads several files in a row and keeps every URL", async () => {
    const upload = vi.fn(async (f: File) => `https://cdn/${f.name}`);
    render(<Harness upload={upload} />);
    await userEvent.upload(screen.getByLabelText("Upload images"), [
      file("a.png"),
      file("b.png"),
      file("c.png"),
    ]);
    await waitFor(() =>
      expect(urls()).toBe("https://cdn/a.png,https://cdn/b.png,https://cdn/c.png"),
    );
    expect(upload).toHaveBeenCalledTimes(3);
  });

  it("does not upload files over the size limit, and tells the user", async () => {
    const upload = vi.fn(async (f: File) => `https://cdn/${f.name}`);
    render(<Harness upload={upload} />);
    await userEvent.upload(screen.getByLabelText("Upload images"), [
      file("big.png", "image/png", 6),
      file("ok.png"),
    ]);
    await waitFor(() => expect(urls()).toBe("https://cdn/ok.png"));
    expect(notify.toast.error).toHaveBeenCalledWith("Please Upload file less than 5mb");
  });

  it("limits the count and shows the full state", async () => {
    const upload = vi.fn(async (f: File) => `https://cdn/${f.name}`);
    render(<Harness upload={upload} initial={["https://cdn/1.png"]} maxFiles={2} />);
    await userEvent.upload(screen.getByLabelText("Upload images"), [file("a.png"), file("b.png")]);
    await waitFor(() => expect(urls()).toBe("https://cdn/1.png,https://cdn/a.png"));
    expect(notify.toast.error).toHaveBeenCalledWith("Only 2 images are allowed to upload");
    expect(screen.getByText("Maximum of 2 images reached")).toBeInTheDocument();
  });

  it("reports an upload failure and keeps the images that did upload", async () => {
    const upload = vi.fn(async (f: File) => {
      if (f.name === "bad.png") throw new ApiError("Upload failed.", 500);
      return `https://cdn/${f.name}`;
    });
    render(<Harness upload={upload} />);
    await userEvent.upload(screen.getByLabelText("Upload images"), [
      file("bad.png"),
      file("good.png"),
    ]);
    await waitFor(() => expect(urls()).toBe("https://cdn/good.png"));
    expect(notify.toast.error).toHaveBeenCalledWith(
      expect.objectContaining({ message: "Upload failed." }),
    );
  });

  it("marks the first image as main, and removes and reorders", () => {
    render(
      <Harness
        upload={vi.fn()}
        initial={["https://cdn/a.png", "https://cdn/b.png", "https://cdn/c.png"]}
      />,
    );
    expect(screen.getByText("Main")).toBeInTheDocument();
    expect(screen.getAllByTestId("image-position").map((n) => n.textContent)).toEqual([
      "1",
      "2",
      "3",
    ]);
    expect(screen.getByLabelText("Move image 1 left")).toBeDisabled();
    expect(screen.getByLabelText("Move image 3 right")).toBeDisabled();
    fireEvent.click(screen.getByLabelText("Move image 2 left"));
    expect(urls()).toBe("https://cdn/b.png,https://cdn/a.png,https://cdn/c.png");
    expect(screen.getAllByTestId("image-position").map((n) => n.textContent)).toEqual([
      "1",
      "2",
      "3",
    ]); // follows the order
    fireEvent.click(screen.getByLabelText("Remove image 1"));
    expect(urls()).toBe("https://cdn/a.png,https://cdn/c.png");
  });
});
