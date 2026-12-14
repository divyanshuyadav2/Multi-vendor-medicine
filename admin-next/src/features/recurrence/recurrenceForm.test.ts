import { describe, expect, it } from "vitest";
import { buildRecurrencePayload, recurrenceSchema } from "./recurrenceForm";

const problems = (v: { title: string; days: string }) => {
  const r = recurrenceSchema.safeParse(v);
  return r.success
    ? {}
    : Object.fromEntries(r.error.issues.map((i) => [String(i.path[0]), i.message]));
};

describe("recurrence form", () => {
  it("accepts a title and a whole number of days", () => {
    expect(problems({ title: "Every five", days: "5" })).toEqual({});
    expect(buildRecurrencePayload({ title: " Every five ", days: "5" })).toEqual({
      title: "Every five",
      days: 5,
    });
  });

  it("wants a title and 1 to 3650 whole days", () => {
    expect(problems({ title: " ", days: "5" }).title).toBeTruthy();
    for (const days of ["", "0", "2.5", "-3", "abc", "3651"]) {
      expect(problems({ title: "x", days }).days).toBeTruthy();
    }
  });
});
