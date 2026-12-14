import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ProductAttributesStep } from "./ProductAttributesStep";

vi.mock("./formApi", () => ({
  PRODUCT_FORM_KEY: "product-form",
  fetchCategoryAttributes: async () => [
    {
      id: 7,
      attribute_name: "Color",
      selected: [],
      attribute_values: [
        { id: 1, attribute_value_name: "Red" },
        { id: 2, attribute_value_name: "Blue" },
      ],
    },
  ],
}));

describe("product attribute values", () => {
  it("are picked from a searchable select with chips", async () => {
    const onChange = vi.fn();
    render(
      <QueryClientProvider client={new QueryClient()}>
        <ProductAttributesStep categoryId={3} selection={{ 7: [1] }} onChange={onChange} />
      </QueryClientProvider>,
    );
    expect(await screen.findByText("Red")).toBeInTheDocument(); // the chip of what is picked
    await userEvent.click(screen.getByRole("combobox", { name: "Color" }));
    await userEvent.type(screen.getByPlaceholderText("Search..."), "blu");
    await userEvent.click(screen.getByRole("option", { name: /Blue/ }));
    expect(onChange).toHaveBeenCalledWith({ 7: [1, 2] });
  });
});
