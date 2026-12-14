import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { OpenHoursEditor } from "./OpenHoursEditor";
import { defaultHours } from "./storeForm";

describe("OpenHoursEditor", () => {
  it("shows a row per day and lets a day be closed and its times changed", () => {
    const onChange = vi.fn();
    render(<OpenHoursEditor value={defaultHours()} onChange={onChange} />);
    expect(screen.getAllByRole("switch")).toHaveLength(7);

    fireEvent.click(screen.getByRole("switch", { name: "Monday open" }));
    expect(onChange.mock.calls[0][0].find((h: { day: string }) => h.day === "Monday").status).toBe(
      "close",
    );

    fireEvent.change(screen.getByLabelText("Tuesday opens at"), { target: { value: "08:30" } });
    expect(onChange.mock.calls[1][0].find((h: { day: string }) => h.day === "Tuesday").from).toBe(
      "08:30",
    );
  });

  it("disables the times of a closed day and shows a day's message", () => {
    const hours = defaultHours().map((h) =>
      h.day === "Sunday" ? { ...h, status: "close" as const } : h,
    );
    const errors = hours.map((h) =>
      h.day === "Monday" ? "Monday must close after it opens" : undefined,
    );
    render(<OpenHoursEditor value={hours} onChange={() => undefined} errors={errors} />);
    expect(screen.getByLabelText("Sunday opens at")).toBeDisabled();
    expect(screen.getByLabelText("Monday closes at")).toBeEnabled();
    expect(screen.getByRole("alert")).toHaveTextContent("Monday must close after it opens");
  });
});
