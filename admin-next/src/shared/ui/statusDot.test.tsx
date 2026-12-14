import { render, screen } from "@testing-library/react";
import { StatusDot } from "./StatusDot";

describe("StatusDot", () => {
  it.each([
    ["draft", "Draft", "bg-warning"],
    ["active", "Active", "bg-success"],
    ["disabled", "Disabled", "bg-danger"],
  ] as const)("shows %s with its colour and a text label", (status, label, colour) => {
    render(<StatusDot status={status} />);
    const dot = screen.getByRole("img", { name: label });
    expect(dot).toHaveClass(colour);
    expect(dot).toHaveAttribute("title", label);
  });
});
