import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MenuCategoriesPage } from "./MenuCategoriesPage";

const post = vi.fn();
vi.mock("@/core/auth", () => ({ http: { post: (...args: unknown[]) => post(...args) } }));
const toast = vi.fn();
vi.mock("@/shared/notify/notifier", () => ({
  notify: {
    error: vi.fn(),
    success: vi.fn(),
    toast: { error: (m: string) => toast(m), success: vi.fn() },
  },
}));
vi.mock("@/shared/layout/PageTitle", () => ({ PageTitle: () => null }));

function setup(kind: "dropdown" | "sidebar") {
  post.mockImplementation(async (path: string) =>
    path === "create_update_sidebar_category"
      ? { status: true, message: "ok" }
      : {
          status: true,
          records: [
            { category_id: 1, id: 1, category_name: "fashion", check: true },
            { category_id: 2, id: 2, category_name: "toys", check: false },
          ],
        },
  );
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MenuCategoriesPage kind={kind} />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  post.mockReset();
  toast.mockReset();
});

describe("MenuCategoriesPage", () => {
  it("ticks the categories the menu already shows", async () => {
    setup("dropdown");
    expect(await screen.findByRole("checkbox", { name: "fashion" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "toys" })).not.toBeChecked();
  });

  it("saves the ticked ids with the menu's type (dropdown 0, sidebar 1)", async () => {
    setup("sidebar");
    fireEvent.click(await screen.findByRole("checkbox", { name: "toys" }));
    fireEvent.click(screen.getByRole("button", { name: "Save Changes" }));
    await waitFor(() =>
      expect(post).toHaveBeenCalledWith("create_update_sidebar_category", {
        category_id: "1,2",
        type: "1",
      }),
    );
  });

  it("will not save an empty selection", async () => {
    setup("dropdown");
    fireEvent.click(await screen.findByRole("checkbox", { name: "fashion" }));
    fireEvent.click(screen.getByRole("button", { name: "Save Changes" }));
    expect(toast).toHaveBeenCalledWith("Please select atleast 1 category");
    expect(post).not.toHaveBeenCalledWith("create_update_sidebar_category", expect.anything());
  });
});
