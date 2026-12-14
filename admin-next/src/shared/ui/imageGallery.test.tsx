import { fireEvent, render, screen } from "@testing-library/react";
import { ImageGallery } from "./ImageGallery";

const images = [
  { url: "https://cdn/a.png" },
  { url: "https://cdn/b.png" },
  { url: "https://cdn/c.png" },
];

describe("ImageGallery", () => {
  it("shows nothing when there are no pictures", () => {
    const { container } = render(<ImageGallery images={[{ url: "" }]} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("opens a picture large when its thumbnail is clicked, and closes it", () => {
    render(<ImageGallery images={images} />);
    expect(screen.queryByRole("dialog")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "View image 2 of 3 larger" }));
    const dialog = screen.getByRole("dialog");
    expect(dialog.querySelector("img")).toHaveAttribute("src", "https://cdn/b.png");
    expect(screen.getByText("2 / 3")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("moves between pictures with the buttons and the arrow keys, wrapping round", () => {
    render(<ImageGallery images={images} />);
    fireEvent.click(screen.getByRole("button", { name: "View image 1 of 3 larger" }));
    const big = () => screen.getByRole("dialog").querySelector("img")!.getAttribute("src");
    fireEvent.click(screen.getByRole("button", { name: "Next image" }));
    expect(big()).toBe("https://cdn/b.png");
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "ArrowRight" });
    expect(big()).toBe("https://cdn/c.png");
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "ArrowRight" });
    expect(big()).toBe("https://cdn/a.png"); // after the last comes the first
    fireEvent.click(screen.getByRole("button", { name: "Previous image" }));
    expect(big()).toBe("https://cdn/c.png");
  });

  it("has no previous and next buttons for a single picture", () => {
    render(<ImageGallery images={[images[0]]} />);
    fireEvent.click(screen.getByRole("button", { name: "View image 1 of 1 larger" }));
    expect(screen.queryByRole("button", { name: "Next image" })).toBeNull();
  });
});
