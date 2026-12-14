import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useSessionStore } from "@/core/auth";
import { ConfirmProvider } from "@/shared/confirm/ConfirmProvider";
import { AttributeProductsPage } from "./AttributeProductsPage";

const get = vi.fn();
const post = vi.fn();
vi.mock("@/core/auth", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/core/auth")>()),
  http: {
    get: (...args: unknown[]) => get(...args),
    post: (...args: unknown[]) => post(...args),
  },
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => "/attribute/attribute-products/7",
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("@/shared/layout/PageTitle", () => ({
  PageTitle: ({ title }: { title: string }) => <h1>{title}</h1>,
}));

const staff = (modules: Record<string, string[]>) => ({
  user_id: 5,
  first_name: "A",
  last_name: "B",
  email: "a@example.com",
  country_id: 1,
  user_type: "vendor",
  role: 1,
  permissions: Object.entries(modules).map(([name, actions]) => ({
    name,
    is_checked: true,
    permission: actions.map((a) => ({ name: a, is_checked: true })),
  })),
});

function show() {
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <ConfirmProvider>
        <AttributeProductsPage attributeId={7} />
      </ConfirmProvider>
    </QueryClientProvider>,
  );
}

describe("the products of an attribute", () => {
  beforeEach(() => {
    get.mockReset();
    post.mockReset();
    get.mockImplementation(async (url: string) =>
      url === "product/list"
        ? {
            status: true,
            data: [
              {
                product_id: 1,
                product_name: "Red Shirt",
                brand: "Acme",
                gtin: "123",
                mpn: "M1",
                status: 1,
                product_store: { store_name: "Main Store" },
              },
            ],
            pagination: { total: 1 },
          }
        : { status: true, records: [{ id: 7, attribute_name: "Color", attribute_values: [] }] },
    );
  });

  it("lists them, asking the server for this attribute only", async () => {
    useSessionStore.setState({ user: staff({ Product: ["VIEW"] }) as never });
    show();
    expect(await screen.findByText("Red Shirt")).toBeInTheDocument();
    expect(screen.getByText("Main Store")).toBeInTheDocument();
    const call = get.mock.calls.find(([url]) => url === "product/list");
    expect(call?.[1].params.attribute_id).toBe(7);
  });

  it("is closed to someone who may not view products, and asks for nothing", () => {
    useSessionStore.setState({ user: staff({ "Product Attribute": ["VIEW"] }) as never });
    show();
    expect(screen.getByRole("alert")).toHaveTextContent(/do not have permission/i);
    expect(get.mock.calls.some(([url]) => url === "product/list")).toBe(false);
  });

  it("has no add box or remove button without the right to edit products and attributes", async () => {
    useSessionStore.setState({ user: staff({ Product: ["VIEW"] }) as never });
    show();
    expect(await screen.findByText("Red Shirt")).toBeInTheDocument();
    expect(screen.queryByLabelText("Add Item to list")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Remove Red Shirt/ })).not.toBeInTheDocument();
  });

  it("finds a product, shows ones already added greyed, and adds the picked one", async () => {
    useSessionStore.setState({
      user: staff({ Product: ["VIEW", "EDIT"], "Product Attribute": ["EDIT"] }) as never,
    });
    post.mockResolvedValue({ status: true, message: "Product added to the attribute." });
    const found = [
      {
        product_id: 1,
        product_name: "Red Shirt",
        price: "20",
        special_price: null,
        featured_image_url: null,
        product_store: { store_name: "Main Store" },
        already_added: true,
      },
      {
        product_id: 3,
        product_name: "Green Cap",
        featured_image_url: null,
        product_store: { store_name: "Main Store" },
        already_added: false,
      },
      {
        product_id: 2,
        product_name: "Blue Hat",
        price: "40",
        special_price: "30",
        featured_image_url: null,
        product_store: { store_name: "Main Store" },
        already_added: false,
      },
    ];
    get.mockImplementation(async (url: string) =>
      url === "product/attribute/products/search"
        ? { status: true, records: found }
        : url === "product/list"
          ? { status: true, data: [], pagination: { total: 0 } }
          : { status: true, records: [{ id: 7, attribute_name: "Color", attribute_values: [] }] },
    );
    show();
    const box = await screen.findByLabelText("Add Item to list");
    await userEvent.click(box);
    expect(screen.getByText(/Type a product name/)).toBeInTheDocument();
    expect(get.mock.calls.some(([url]) => url === "product/attribute/products/search")).toBe(false);
    await userEvent.type(box, "hat");
    expect(await screen.findByText("✓ Already added")).toBeInTheDocument();
    expect(screen.queryByText(/OFF/)).not.toBeInTheDocument(); // no prices in the admin list
    await userEvent.click(screen.getByRole("option", { name: /Red Shirt/ })); // already on it: not tickable
    expect(screen.getByRole("button", { name: "Add to List" })).toBeDisabled();
    await userEvent.click(screen.getByRole("option", { name: /Blue Hat/ }));
    await userEvent.click(screen.getByRole("option", { name: /Green Cap/ })); // several can be ticked
    await userEvent.click(screen.getByRole("button", { name: "Add 2 to List" }));
    await vi.waitFor(() =>
      expect(post).toHaveBeenCalledWith("product/attribute/products/add", {
        attribute_id: 7,
        product_ids: [2, 3],
      }),
    );
  });
});
