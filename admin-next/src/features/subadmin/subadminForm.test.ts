import { describe, expect, it } from "vitest";
import {
  buildSubadminPayload,
  draftProblems,
  emptySubadmin,
  subadminSchema,
  valuesFromSubadmin,
  type SubadminFormValues,
} from "./subadminForm";
import type { Subadmin } from "./types";

const complete = (): SubadminFormValues => ({
  ...emptySubadmin(2),
  image: { image_name: "me.png", dir_name: "uploads", url: "http://x/me.png" },
  first_name: "Wendy",
  last_name: "Wu",
  gender: "female",
  dob: "1990-04-02",
  employee_position_name: "Manager",
  role: "12",
  email: "wendy@example.com",
  mobile: "65551234",
  ID_type: "passport",
  ID_number: "P123",
  state: "Panamá",
  city: "Panamá",
  township: "Bella Vista",
  neighborhood: "El Cangrejo",
  address_1: "Calle 1",
  address_2: "Piso 2",
});
const problems = (values: object) => {
  const r = subadminSchema.safeParse(values);
  return r.success ? [] : r.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`);
};

describe("sub admin rules", () => {
  it("accepts a finished sub admin and asks for every required field of an empty one", () => {
    expect(problems(complete())).toEqual([]);
    expect(problems(emptySubadmin(1)).map((p) => p.split(":")[0])).toEqual([
      "image",
      "first_name",
      "last_name",
      "gender",
      "dob",
      "employee_position_name",
      "role",
      "email",
      "mobile",
      "ID_type",
      "ID_number",
      "state",
      "city",
      "address_1",
      "address_2",
    ]);
  });

  it("asks Panama for a township and a neighborhood, and other countries for neither", () => {
    expect(problems({ ...complete(), township: "", neighborhood: "" })).toEqual([
      "township: Township is required",
      "neighborhood: Neighborhood is required",
    ]);
    expect(problems({ ...complete(), country: "India", township: "", neighborhood: "" })).toEqual(
      [],
    );
    expect(problems({ ...complete(), country: "" })).toEqual(["country: Country is required"]);
    expect(emptySubadmin(1)).toMatchObject({ country: "India", calling_code: "+91" });
    expect(emptySubadmin(2)).toMatchObject({ country: "Panama", calling_code: "+507" });
  });

  it("asks nothing of a draft but an email", () => {
    expect(draftProblems(emptySubadmin(1))).toEqual([
      { field: "email", message: "Email is required" },
    ]);
    expect(draftProblems({ ...emptySubadmin(1), email: "a@b.co" })).toEqual([]);
  });
});

describe("what is sent and what is shown", () => {
  it("sends the person's part and the identity and address", () => {
    expect(buildSubadminPayload({ ...complete(), active: false }, { userId: 9 })).toMatchObject({
      user_id: 9,
      first_name: "Wendy",
      status: 0,
      employee_position: "12",
      image_name: "me.png",
      dir_name: "uploads",
      ID_type: "passport",
      ID_number: "P123",
      country: "Panama",
      state: "Panamá",
      address_2: "Piso 2",
    });
  });

  it("fills the form from a sub admin", () => {
    const m = {
      id: 5,
      email: "s@x.com",
      first_name: "Sam",
      last_name: "Q",
      image_name: "s.png",
      dir_name: "uploads",
      image_url: "http://x/s.png",
      calling_code: "+91",
      mobile: "98",
      employee_position: 7,
      employee_position_name: "Boss",
      role_name: "R",
      dob: "1990-01-01",
      gender: "male",
      ID_number: "A1",
      ID_type: "passport",
      country: "India",
      state: "Kerala",
      city: "Kochi",
      township: null,
      neighborhood: null,
      address_1: "a",
      address_2: "b",
      status: 1,
      subadmin_status: 1,
      created_by: "",
      created_by_email: null,
      created_at: null,
    } as Subadmin;
    expect(valuesFromSubadmin(m, 1)).toMatchObject({
      first_name: "Sam",
      role: "7",
      state: "Kerala",
      township: "",
      ID_type: "passport",
      active: true,
      image: { image_name: "s.png", url: "http://x/s.png" },
    });
  });
});
