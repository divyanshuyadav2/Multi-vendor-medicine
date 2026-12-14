import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { FormProvider, useForm, useWatch } from "react-hook-form";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { StaffMember } from "@/features/staff/types";
import { StoreStaffStep } from "./StoreStaffStep";
import { emptyStore, INDIA, type StoreFormValues } from "./storeForm";

const fetchStaffChoices = vi.fn();
vi.mock("./storeFormApi", () => ({
  STORE_FORM_KEY: "store-form",
  fetchStaffChoices: (...args: unknown[]) => fetchStaffChoices(...args),
}));
vi.mock("@/core/auth", () => ({ Can: ({ children }: { children: React.ReactNode }) => children }));
// The real window holds the whole staff form; what matters here is what the store step does with its result.
vi.mock("@/features/staff/StaffFormDialog", () => ({
  StaffFormDialog: ({
    staffId,
    onSaved,
  }: {
    staffId: number | null | undefined;
    onSaved: (userId: number | undefined, created: boolean) => void;
  }) =>
    staffId === undefined ? null : (
      <div role="dialog" aria-label="staff window">
        {staffId === null ? "adding" : `changing ${staffId}`}
        <button onClick={() => onSaved(99, staffId === null)}>save</button>
      </div>
    ),
}));

const member = (id: number, first: string): StaffMember =>
  ({
    id,
    first_name: first,
    last_name: "Staff",
    email: `${first}@example.com`,
    employee_position_name: "Cashier",
    mobile: "123",
    calling_code: "+91",
    image_url: null,
  }) as StaffMember;

function Chosen() {
  const ids = useWatch<StoreFormValues, "staff_ids">({ name: "staff_ids" });
  return <output aria-label="chosen">{ids.join(",")}</output>;
}

function Harness() {
  const methods = useForm<StoreFormValues>({ defaultValues: emptyStore(INDIA, "1") });
  return (
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <FormProvider {...methods}>
        <StoreStaffStep />
        <Chosen />
      </FormProvider>
    </QueryClientProvider>
  );
}

describe("store staff step: the staff window", () => {
  beforeEach(() => {
    fetchStaffChoices.mockReset();
    fetchStaffChoices.mockResolvedValue([member(1, "Ann"), member(2, "Ben")]);
  });

  it("opens the add window on the same page and, once a member is saved, refreshes the list and ticks them", async () => {
    render(<Harness />);
    await screen.findByText("Ann Staff");
    expect(fetchStaffChoices).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: /Add Staff-Member/ }));
    expect(screen.getByRole("dialog", { name: "staff window" })).toHaveTextContent("adding");
    fetchStaffChoices.mockResolvedValue([member(1, "Ann"), member(2, "Ben"), member(99, "New")]);
    fireEvent.click(screen.getByRole("button", { name: "save" }));

    await screen.findByText("New Staff");
    expect(screen.queryByRole("dialog", { name: "staff window" })).toBeNull();
    expect(screen.getByLabelText("chosen")).toHaveTextContent("99");
    expect(fetchStaffChoices).toHaveBeenCalledTimes(2);
  });

  it("changing a member opens the window for them but does not tick anyone", async () => {
    render(<Harness />);
    await screen.findByText("Ben Staff");
    fireEvent.click(screen.getByRole("button", { name: "Edit Ben Staff" }));
    expect(screen.getByRole("dialog", { name: "staff window" })).toHaveTextContent("changing 2");
    fireEvent.click(screen.getByRole("button", { name: "save" }));
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "staff window" })).toBeNull());
    expect(screen.getByLabelText("chosen")).toHaveTextContent("");
  });
});
