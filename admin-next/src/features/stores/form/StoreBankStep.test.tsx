import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { FormProvider, useForm } from "react-hook-form";
import { describe, expect, it, vi } from "vitest";
import { StoreBankStep } from "./StoreBankStep";
import { emptyStore, INDIA, PANAMA, type StoreFormValues } from "./storeForm";

vi.mock("./storeFormApi", () => ({
  STORE_FORM_KEY: "store-form",
  fetchBanks: async () => [],
  fetchAccountTypes: async () => [],
}));
const provinces = [
  {
    id: 7,
    name: "Panamá",
    districts: [
      { id: 1, name: "Panamá", townships: [{ id: 1, name: "San Francisco" }] },
      { id: 2, name: "San Miguelito", townships: [{ id: 2, name: "Amelia" }] },
    ],
  },
  { id: 8, name: "Colón", districts: [{ id: 3, name: "Colón", townships: [] }] },
];
vi.mock("@/shared/reference/useReference", () => ({ useStates: () => ({ data: provinces }) }));
vi.mock("@/shared/reference/ReferenceSelects", () => ({
  StateSelect: () => <select aria-label="State" />,
}));

function Harness({ country }: { country: number }) {
  const methods = useForm<StoreFormValues>({ defaultValues: emptyStore(country, "1") });
  return (
    <QueryClientProvider client={new QueryClient()}>
      <FormProvider {...methods}>
        <StoreBankStep countryId={country} />
      </FormProvider>
    </QueryClientProvider>
  );
}

const labels = () =>
  screen.getAllByText(/./, { selector: "label" }).map((l) => l.textContent?.replace(/\s*\*$/, ""));

describe("the bank address of a Panama store", () => {
  it("is in the old order, with the renamed street lines", () => {
    render(<Harness country={PANAMA} />);
    const order = labels().filter((l) =>
      [
        "Province",
        "District",
        "Township",
        "Neighborhood",
        "Street or Avenue",
        "Name of Building, Floor, Office No., etc.",
      ].includes(l ?? ""),
    );
    expect(order).toEqual([
      "Province",
      "District",
      "Township",
      "Neighborhood",
      "Street or Avenue",
      "Name of Building, Floor, Office No., etc.",
    ]);
    expect(screen.queryByText("Address Line 1")).not.toBeInTheDocument();
  });

  it("limits the districts to the province and the townships to the district", async () => {
    render(<Harness country={PANAMA} />);
    const [province, district, township] = [
      screen.getByLabelText(/^Province/),
      screen.getByLabelText(/^District/),
      screen.getByLabelText(/^Township/),
    ];
    const names = (select: HTMLElement) =>
      Array.from(select.querySelectorAll("option")).map((o) => o.textContent);
    expect(district).toBeDisabled();
    expect(township).toBeDisabled();

    await userEvent.selectOptions(province, "7");
    expect(names(district)).toEqual(["Select District", "Panamá", "San Miguelito"]);
    expect(township).toBeDisabled();

    await userEvent.selectOptions(district, "San Miguelito");
    expect(names(township)).toEqual(["Select Township", "Amelia"]);

    await userEvent.selectOptions(province, "8"); // another province clears what sat below it
    expect(names(district)).toEqual(["Select District", "Colón"]);
    expect(district).toHaveValue("");
    expect(township).toBeDisabled();
  });
});

describe("the bank address of an India store", () => {
  it("keeps its two address lines", () => {
    render(<Harness country={INDIA} />);
    expect(screen.getByLabelText(/Address Line 1/)).toBeInTheDocument();
    expect(screen.queryByText("Street or Avenue")).not.toBeInTheDocument();
  });
});
