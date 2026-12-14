import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { FormProvider, useForm, useWatch } from "react-hook-form";
import { StrictMode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ProductCategoryStep } from "./ProductCategoryStep";

const api = vi.hoisted(() => ({ fetchChildren: vi.fn() }));
vi.mock("@/features/categories/api", () => ({ fetchChildren: api.fetchChildren }));
vi.mock("./formApi", () => ({ PRODUCT_FORM_KEY: "product-form", searchCategories: vi.fn() }));

const TREE: Record<string, { id: number; category_name: string }[]> = {
  top: [
    { id: 1, category_name: "Clothing" },
    { id: 2, category_name: "Home" },
  ],
  "1": [{ id: 11, category_name: "Sarees" }],
  "2": [],
  "11": [],
};

function Harness({ start }: { start?: { id: number; name: string; path: string[] } }) {
  const methods = useForm<{ category: { id: number; name: string; path: string[] } | null }>({
    defaultValues: { category: start ?? null },
  });
  const chosen = useWatch({ control: methods.control, name: "category" });
  return (
    <QueryClientProvider client={new QueryClient()}>
      <FormProvider {...(methods as unknown as React.ComponentProps<typeof FormProvider>)}>
        <ProductCategoryStep onPicked={() => undefined} />
        <output data-testid="chosen">
          {chosen ? `${chosen.id}:${chosen.path.join(">")}` : "none"}
        </output>
      </FormProvider>
    </QueryClientProvider>
  );
}

async function pick(label: RegExp | string, option: string) {
  fireEvent.click(await screen.findByRole("combobox", { name: label }));
  fireEvent.click(await screen.findByRole("option", { name: option }));
}

describe("category step: Select Category dropdowns", () => {
  beforeEach(() => {
    api.fetchChildren.mockReset();
    api.fetchChildren.mockImplementation(
      async (parent: number | null) => TREE[parent ? String(parent) : "top"] ?? [],
    );
  });

  it("opens a sub-category list for a parent, takes it at once, and narrows down to the deeper choice", async () => {
    render(<Harness />);
    await pick("Parent Id", "Clothing");
    expect(screen.getByTestId("chosen")).toHaveTextContent("1:Clothing"); // a parent can be taken as it is
    await pick("Sub-Category(level-1)", "Sarees");
    await waitFor(() =>
      expect(screen.getByTestId("chosen")).toHaveTextContent("11:Clothing>Sarees"),
    );
  });

  it("still loads the lists when React runs the effect twice (development Strict Mode)", async () => {
    render(
      <StrictMode>
        <Harness />
      </StrictMode>,
    );
    expect(await screen.findByRole("combobox", { name: "Parent Id" })).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByText("Loading...")).not.toBeInTheDocument());
  });

  it("takes a top-level category that has no children at once", async () => {
    render(<Harness />);
    await pick("Parent Id", "Home");
    await waitFor(() => expect(screen.getByTestId("chosen")).toHaveTextContent("2:Home"));
  });

  it("opens the chain down the path of the product's own category", async () => {
    render(<Harness start={{ id: 11, name: "Sarees", path: ["Clothing", "Sarees"] }} />);
    expect(
      await screen.findByRole("combobox", { name: "Sub-Category(level-1)" }),
    ).toHaveTextContent("Sarees");
    expect(screen.getByRole("combobox", { name: "Parent Id" })).toHaveTextContent("Clothing");
  });
});
