import { describe, expect, it } from "vitest";
import {
  buildStaffPayload,
  draftProblems,
  EMPTY_STAFF,
  staffSchema,
  valuesFromStaff,
  type StaffFormValues,
} from "./staffForm";
import type { StaffMember } from "./types";

const complete = (): StaffFormValues => ({
  ...EMPTY_STAFF,
  image: { image_name: "me.png", dir_name: "uploads", url: "http://x/me.png" },
  first_name: "Wendy",
  last_name: "Wu",
  gender: "female",
  dob: "1995-04-02",
  employee_position_name: "Cashier",
  role: "12",
  email: "wendy@example.com",
  mobile: "9876543210",
});
const problems = (values: object) => {
  const r = staffSchema.safeParse(values);
  return r.success ? [] : r.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`);
};

describe("staff rules", () => {
  it("accepts a finished staff member and asks for every required field of an empty one", () => {
    expect(problems(complete())).toEqual([]);
    expect(problems(EMPTY_STAFF).map((p) => p.split(":")[0])).toEqual([
      "image",
      "first_name",
      "last_name",
      "gender",
      "dob",
      "employee_position_name",
      "role",
      "email",
      "mobile",
    ]);
  });

  it("checks the email and that the person was born before today", () => {
    expect(problems({ ...complete(), email: "nope" })).toEqual([
      "email: Enter a valid email address",
    ]);
    const tomorrow = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
    expect(problems({ ...complete(), dob: tomorrow })).toEqual([
      "dob: Date of birth must be before today",
    ]);
  });

  it("asks nothing of a draft but an email, and what is filled in must be valid", () => {
    expect(draftProblems(EMPTY_STAFF)).toEqual([{ field: "email", message: "Email is required" }]);
    expect(draftProblems({ ...EMPTY_STAFF, email: "nope" })).toEqual([
      { field: "email", message: "Enter a valid email address" },
    ]);
    expect(draftProblems({ ...EMPTY_STAFF, email: "a@b.co" })).toEqual([]);
  });
});

describe("what is sent and what is shown", () => {
  it("sends the photo as name and folder, the status as 1 or 0, and the stores as ids", () => {
    const payload = buildStaffPayload(
      { ...complete(), store_ids: [3, 4], active: false },
      { userId: 9 },
    );
    expect(payload).toMatchObject({
      user_id: 9,
      first_name: "Wendy",
      email: "wendy@example.com",
      image_name: "me.png",
      dir_name: "uploads",
      employee_position: "12",
      employee_position_name: "Cashier",
      status: 0,
      store_id: [3, 4],
      dob: "1995-04-02",
    });
    expect(JSON.stringify(payload)).not.toContain("http://x/me.png");
    expect(buildStaffPayload(complete())).not.toHaveProperty("user_id");
  });

  it("fills the form from a staff member, leaving the photo empty when there is none", () => {
    const member = {
      id: 5,
      first_name: "Sam",
      last_name: "Q",
      email: "s@x.com",
      image_name: "s.png",
      dir_name: "uploads",
      image_url: "http://x/s.png",
      calling_code: "+507",
      mobile: "123",
      employee_position: 7,
      employee_position_name: "Cashier",
      role_name: "R",
      dob: "1990-01-01",
      gender: "male",
      status: 1,
      store_id: [2],
      store_name: ["Main"],
      created_by: "",
      created_by_email: null,
      created_at: null,
    } as StaffMember;
    expect(valuesFromStaff(member)).toMatchObject({
      first_name: "Sam",
      role: "7",
      active: true,
      store_ids: [2],
      calling_code: "+507",
      gender: "male",
      image: { image_name: "s.png", dir_name: "uploads", url: "http://x/s.png" },
    });
    expect(
      valuesFromStaff({ ...member, image_url: null, status: 0, employee_position: null }),
    ).toMatchObject({
      image: null,
      active: false,
      role: "",
    });
  });
});
