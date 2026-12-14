import { render, screen } from "@testing-library/react";
import { Checkbox } from "./Checkbox";

describe("Checkbox", () => {
  it("stays controlled when its value is missing and later given, without a React warning", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const { rerender } = render(
      <Checkbox label="Dashboard" checked={undefined} onChange={() => {}} />,
    );
    expect(screen.getByRole("checkbox")).not.toBeChecked();
    rerender(<Checkbox label="Dashboard" checked onChange={() => {}} />);
    expect(screen.getByRole("checkbox")).toBeChecked();
    rerender(<Checkbox label="Dashboard" checked={undefined} onChange={() => {}} />);
    expect(screen.getByRole("checkbox")).not.toBeChecked();
    expect(error).not.toHaveBeenCalled();
    error.mockRestore();
  });

  it("is left alone when it has no checked prop (react-hook-form's register)", () => {
    render(<Checkbox label="Terms" defaultChecked />);
    expect(screen.getByRole("checkbox")).toBeChecked();
  });
});
