import { render, screen } from "@testing-library/react";
import { ImageGuidelines } from "./ImageGuidelines";

describe("ImageGuidelines", () => {
  it("lists the four rules with the number and the kind of pictures", () => {
    render(<ImageGuidelines noun="Store" max={5} />);
    expect(screen.getByText("The first image will be the main image.")).toBeInTheDocument();
    expect(
      screen.getByText("Upload using *.png, *.jpg, *.jpeg files, max 5 MB per file."),
    ).toBeInTheDocument();
    expect(screen.getByText("Share up to 5 Store Images.")).toBeInTheDocument();
    expect(screen.getByText("Reorder images using drag and drop.")).toBeInTheDocument();
  });
  it("follows the limit it is given", () => {
    render(<ImageGuidelines noun="Product" max={10} maxMb={2} />);
    expect(screen.getByText("Share up to 10 Product Images.")).toBeInTheDocument();
    expect(screen.getByText(/max 2 MB per file/)).toBeInTheDocument();
  });
});
