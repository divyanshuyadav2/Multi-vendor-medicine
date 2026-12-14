import { beforeEach, describe, expect, it, vi } from "vitest";

const post = vi.fn();
vi.mock("@/core/auth", () => ({
  http: { post: (...args: unknown[]) => post(...args), get: vi.fn() },
}));

import { importProducts } from "./formApi";

describe("importProducts", () => {
  beforeEach(() => post.mockReset());

  it("fills in the lists the page reads when the server only refuses with a message", async () => {
    post.mockResolvedValue({ status: false, message: "The store id field is required." });
    const result = await importProducts(1, new File(["x"], "p.csv"));
    expect(result.status).toBe(false);
    expect(result.message).toBe("The store id field is required.");
    expect(result.data).toEqual([]);
    expect(result.validation_errors).toEqual([]);
  });

  it("keeps what the server sent for a finished import", async () => {
    post.mockResolvedValue({
      status: true,
      message: "1 product(s) processed successfully.",
      data: [{ id: 5 }],
      validation_errors: ["Row 3: bad price"],
      summary: { total_processed: 2, total_errors: 1, total_duplicates: 0 },
    });
    const result = await importProducts(1, new File(["x"], "p.csv"));
    expect(result.data).toEqual([{ id: 5 }]);
    expect(result.validation_errors).toEqual(["Row 3: bad price"]);
    expect(result.summary.total_errors).toBe(1);
  });
});
