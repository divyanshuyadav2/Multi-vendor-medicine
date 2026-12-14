import { describe, expect, it } from "vitest";
import {
  ADULT_MESSAGE,
  emptyPerson,
  latestBirthday,
  personDraftProblems,
  phoneMaxDigits,
  phoneProblem,
} from "./personForm";

describe("a person must be at least 18 years old", () => {
  it("finds the newest allowed birthday", () => {
    expect(latestBirthday(new Date(2026, 11, 4))).toBe("2008-12-04");
  });

  it("refuses a birthday under 18 years ago in a draft, and accepts exactly 18", () => {
    const base = { ...emptyPerson(2), email: "a@b.co" };
    const limit = latestBirthday();
    expect(personDraftProblems({ ...base, dob: limit })).toEqual([]);
    const young = new Date(Date.parse(limit) + 86_400_000).toISOString().slice(0, 10);
    expect(personDraftProblems({ ...base, dob: young }).map((p) => p.message)).toEqual([
      ADULT_MESSAGE,
    ]);
  });
});

describe("a phone number in Panama", () => {
  it("stops at 8 digits", () => {
    expect(phoneMaxDigits("+507")).toBe(8);
    expect(phoneMaxDigits("+1")).toBe(15);
  });

  it("needs 7 or 8 digits", () => {
    expect(phoneProblem("+507", "1234567")).toBeNull();
    expect(phoneProblem("+507", "12345678")).toBeNull();
    expect(phoneProblem("+507", "123456")).not.toBeNull();
    expect(phoneProblem("+507", "123456789")).not.toBeNull();
  });

  it("leaves other countries alone", () => {
    expect(phoneProblem("+1", "123")).toBeNull();
  });

  it("is checked in a draft too", () => {
    const base = { ...emptyPerson(2), email: "a@b.co", mobile: "123456789" };
    expect(personDraftProblems(base).map((p) => p.field)).toEqual(["mobile"]);
  });
});

describe("a phone number in India", () => {
  it("has exactly 10 digits", () => {
    expect(phoneMaxDigits("+91")).toBe(10);
    expect(phoneProblem("+91", "9876543210")).toBeNull();
    expect(phoneProblem("+91", "987654321")).toBe("A phone number in India has 10 digits");
    expect(phoneProblem("+91", "98765432101")).not.toBeNull();
  });

  it("is checked in a draft too", () => {
    const base = { ...emptyPerson(1), email: "a@b.co", mobile: "12345" };
    expect(personDraftProblems(base).map((p) => p.field)).toEqual(["mobile"]);
  });
});
