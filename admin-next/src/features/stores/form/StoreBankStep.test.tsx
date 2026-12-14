import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { FormProvider, useForm } from "react-hook-form";
import { describe, expect, it, vi } from "vitest";
import { StoreBankStep } from "./StoreBankStep";
import { emptyStore, type StoreFormValues } from "./storeForm";

vi.mock("./storeFormApi", () => ({
  STORE_FORM_KEY: "store-form",
  fetchBanks: async () => [],
  fetchAccountTypes: async () => [],
}));
vi.mock("@/shared/reference/ReferenceSelects", () => ({
  StateSelect: () => <select aria-label="State" />,
}));

function Harness() {
  const methods = useForm<StoreFormValues>({ defaultValues: emptyStore("1") });
  return (
    <QueryClientProvider client={new QueryClient()}>
      <FormProvider {...methods}>
        <StoreBankStep />
      </FormProvider>
    </QueryClientProvider>
  );
}

describe("the bank address of a store", () => {
  it("is in India, with two address lines, a city and a state", () => {
    render(<Harness />);
    expect(screen.getByRole("option", { name: "India" })).toBeInTheDocument();
    expect(screen.getByLabelText(/Address Line 1/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Address Line 2/)).toBeInTheDocument();
    expect(screen.getByLabelText(/^City/)).toBeInTheDocument();
    expect(screen.queryByText("Township")).not.toBeInTheDocument();
    expect(screen.queryByText("Province")).not.toBeInTheDocument();
  });
});
