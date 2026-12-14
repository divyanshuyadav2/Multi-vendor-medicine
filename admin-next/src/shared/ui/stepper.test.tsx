import { fireEvent, render, screen } from "@testing-library/react";
import { Stepper } from "./Stepper";

const steps = ["Store details", "Staff", "Bank"];

describe("Stepper", () => {
  it("marks the current step and shows progress", () => {
    render(<Stepper steps={steps} current={1} />);
    expect(screen.getByText("Staff").closest("li")).toHaveAttribute("aria-current", "step");
    expect(screen.getByText("Store details").closest("li")).not.toHaveAttribute("aria-current");
  });
  it("lets the user go back to an earlier step, but not jump ahead", () => {
    const onStepClick = vi.fn();
    render(<Stepper steps={steps} current={1} onStepClick={onStepClick} />);
    fireEvent.click(screen.getByRole("button", { name: /Store details/ }));
    expect(onStepClick).toHaveBeenCalledWith(0);
    expect(screen.queryByRole("button", { name: /Bank/ })).toBeNull();
    expect(screen.queryByRole("button", { name: /Staff/ })).toBeNull();
  });
  it("lets the user jump to a step that has errors, even ahead of the current one", () => {
    const onStepClick = vi.fn();
    render(<Stepper steps={steps} current={0} errorSteps={[2]} onStepClick={onStepClick} />);
    fireEvent.click(screen.getByRole("button", { name: /Bank/ }));
    expect(onStepClick).toHaveBeenCalledWith(2);
    expect(screen.getByText("has errors")).toBeInTheDocument();
  });
  it("shows finished steps green with a tick, the current one blue and the rest grey", () => {
    render(<Stepper steps={steps} current={1} />);
    const circle = (name: string) =>
      screen.getByText(name).closest("li")!.querySelector("span.rounded-full")!;
    expect(circle("Store details").className).toContain("border-success");
    expect(circle("Store details").textContent).toBe(""); // a tick (an icon), not the number
    expect(circle("Staff").className).toContain("border-primary");
    expect(circle("Staff").textContent).toBe("2");
    expect(circle("Bank").className).toContain("border-border");
  });
  it("has no buttons without a click handler", () => {
    render(<Stepper steps={steps} current={2} />);
    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });
});
