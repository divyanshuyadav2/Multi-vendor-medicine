import { describe, expect, it } from "vitest";
import type { StaffMember } from "@/features/staff/types";
import { filterStaff, staffName, staffPhone, toggleAll } from "./staffTable";

const member = (over: Partial<StaffMember>): StaffMember =>
  ({
    id: 1,
    first_name: "QA",
    last_name: "Staff",
    email: "pantheia.qa.staff1@yopmail.com",
    calling_code: "+91",
    mobile: "9876543210",
    employee_position_name: "QA Tester",
    ...over,
  }) as StaffMember;

const list = [
  member({ id: 1 }),
  member({
    id: 2,
    first_name: "tes",
    last_name: "dddd",
    email: "raiabhishekkumar@gmail.com",
    employee_position_name: "Cashier",
    mobile: "25556257",
  }),
  member({
    id: 3,
    first_name: null,
    last_name: null,
    email: "only@mail.com",
    employee_position_name: "Guard",
    mobile: null,
  }),
];

describe("store staff table", () => {
  it("shows a name (or the email) and a phone number", () => {
    expect(staffName(list[0])).toBe("QA Staff");
    expect(staffName(list[2])).toBe("only@mail.com");
    expect(staffPhone(list[0])).toBe("+91 9876543210");
    expect(staffPhone(list[2])).toBe("-");
  });

  it("finds staff by any word of their name, position, email or phone, in any order", () => {
    const ids = (k: string) => filterStaff(list, k).map((m) => m.id);
    expect(ids("")).toEqual([1, 2, 3]);
    expect(ids("qa tester")).toEqual([1]);
    expect(ids("tester QA")).toEqual([1]);
    expect(ids("cashier")).toEqual([2]);
    expect(ids("yopmail")).toEqual([1]);
    expect(ids("25556")).toEqual([2]);
    expect(ids("qa nobody")).toEqual([]);
  });

  it("selects or clears the shown rows without touching the ones a search hides", () => {
    expect(toggleAll([9], [1, 2], true)).toEqual([9, 1, 2]);
    expect(toggleAll([9, 1, 2], [1, 2], false)).toEqual([9]);
    expect(toggleAll([1], [1, 2], true)).toEqual([1, 2]); // no duplicate
  });
});
