import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { FormProvider, useForm } from "react-hook-form";
import { describe, expect, it, vi } from "vitest";
import { PersonFields } from "./PersonFields";
import { emptyPerson, type PersonValues } from "./personForm";

vi.mock("@/features/roles/api", () => ({
  ROLE_CHOICES_KEY: "role-choices",
  fetchRoleChoices: async () => [],
}));

function Harness({ stores }: { stores?: React.ReactNode }) {
  const methods = useForm<PersonValues>({ defaultValues: emptyPerson(1) });
  return (
    <QueryClientProvider client={new QueryClient()}>
      <FormProvider {...methods}>
        <PersonFields editing={false} stores={stores} />
      </FormProvider>
    </QueryClientProvider>
  );
}

/** The labels and the status switch, in the order they sit on the page. */
const order = () =>
  Array.from(document.querySelectorAll("label, [role=switch]")).map((n) =>
    n.getAttribute("role") === "switch" ? "Status" : (n.textContent ?? "").replace(/\s*\*$/, ""),
  );

describe("the order of the person fields", () => {
  it("follows the old staff form when the stores are given: the status sits before email and phone", () => {
    render(<Harness stores={<p>Affiliated Stores box</p>} />);
    expect(screen.getByText("Affiliated Stores box")).toBeInTheDocument();
    const names = order().filter((n) =>
      [
        "First Name",
        "Last Name",
        "Gender",
        "Date of Birth",
        "Employee Position",
        "Role",
        "Status",
        "Email",
        "Phone Number",
      ].includes(n),
    );
    expect(names).toEqual([
      "First Name",
      "Last Name",
      "Gender",
      "Date of Birth",
      "Employee Position",
      "Role",
      "Status",
      "Email",
      "Phone Number",
    ]);
    const stores = screen.getByText("Affiliated Stores box");
    const gender = screen.getByLabelText(/Date of Birth/);
    const position = screen.getByLabelText(/Employee Position/);
    expect(gender.compareDocumentPosition(stores) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(
      stores.compareDocumentPosition(position) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("keeps the sub admin order without stores: email and phone before position and role, and no status inside", () => {
    render(<Harness />);
    const names = order();
    expect(names.indexOf("Email")).toBeLessThan(names.indexOf("Employee Position"));
    expect(names).not.toContain("Status");
  });
});
