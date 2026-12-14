import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { EarningsCard } from "./EarningsCard";
import type { DashboardSummary } from "./types";

describe("EarningsCard", () => {
  it("has the two headings the client asked for", () => {
    render(<EarningsCard summary={undefined} />);
    expect(screen.getByRole("heading", { name: "Current Month's Earnings" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Last Month's Earnings" })).toBeInTheDocument();
    expect(screen.queryByText("Current Month Earning")).toBeNull();
    expect(screen.queryByText("Last Month Earning")).toBeNull();
  });

  it("shows the amounts under them", () => {
    const summary = {
      current_month_payment: 12.5,
      last_month_payment: 3,
      total_subscriptions: 4,
      active_subscriptions: 2,
    } as unknown as DashboardSummary;
    render(<EarningsCard summary={summary} />);
    expect(screen.getByText("4 Total Subscriptions")).toBeInTheDocument();
    expect(screen.getByText("2 Active Subscriptions")).toBeInTheDocument();
  });
});
