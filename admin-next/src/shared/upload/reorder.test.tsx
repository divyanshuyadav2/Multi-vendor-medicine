import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ImageUploader } from "./ImageUploader";

describe("ImageUploader drag reorder", () => {
  it("moves a dragged image to where it is dropped, so the first one becomes the main image", () => {
    const onChange = vi.fn();
    render(
      <ImageUploader
        value={["a.png", "b.png", "c.png"]}
        onChange={onChange}
        upload={async () => "x"}
      />,
    );
    const items = screen.getAllByRole("listitem");
    fireEvent.dragStart(items[2], { dataTransfer: { effectAllowed: "" } });
    fireEvent.dragOver(items[0]);
    fireEvent.drop(items[0]);
    expect(onChange).toHaveBeenCalledWith(["c.png", "a.png", "b.png"]);
    expect(screen.getByText(/Drag images to reorder/)).toBeTruthy();
  });

  it("ignores a drop that did not start on an image", () => {
    const onChange = vi.fn();
    render(
      <ImageUploader value={["a.png", "b.png"]} onChange={onChange} upload={async () => "x"} />,
    );
    fireEvent.drop(screen.getAllByRole("listitem")[0]);
    expect(onChange).not.toHaveBeenCalled();
  });
});
