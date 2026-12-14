import { cn } from "./cn";

describe("cn", () => {
  it("merges and de-duplicates tailwind classes", () => {
    expect(cn("p-2", "p-4", false && "hidden")).toBe("p-4");
  });
});
