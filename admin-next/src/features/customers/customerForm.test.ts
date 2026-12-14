import { describe, expect, it } from "vitest";
import {
  buildCustomerPayload,
  customerSchema,
  valuesFromCustomer,
  type CustomerFormValues,
} from "./customerForm";
import type { Customer } from "./types";

const complete = (): CustomerFormValues => ({
  image: null,
  first_name: "Cam",
  last_name: "Dupont",
  gender: "female",
  dob: "1992-03-04",
  email: "c@x.com",
  calling_code: "+91",
  mobile: "9876543210",
  active: true,
  address: "1 Main",
  address_1: "",
  landmark: "",
  neighborhood: "",
  city: "Kochi",
  township: "",
  state_id: "7",
});
const problems = (v: object) => {
  const r = customerSchema.safeParse(v);
  return r.success ? [] : r.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`);
};

describe("customer rules", () => {
  it("accepts a customer with no photo and no address", () => {
    expect(problems(complete())).toEqual([]);
    expect(problems({ ...complete(), address: "", city: "", state_id: "" })).toEqual([]);
  });

  it("asks for a name, gender, birthday and a mobile of 8 to 12 digits", () => {
    expect(problems({ ...complete(), first_name: "", gender: "", dob: "", mobile: "" })).toEqual([
      "first_name: First name is required",
      "gender: Gender is required",
      "dob: Date of birth is required",
      "mobile: Phone number is required",
    ]);
    expect(problems({ ...complete(), mobile: "12345" })).toEqual([
      "mobile: Phone number must be 8 to 12 digits",
    ]);
    expect(problems({ ...complete(), mobile: "1234567890123" })).toEqual([
      "mobile: Phone number must be 8 to 12 digits",
    ]);
    const tomorrow = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
    expect(problems({ ...complete(), dob: tomorrow })).toEqual([
      "dob: Date of birth must be before today",
    ]);
  });
});

describe("the email", () => {
  it("is required and must look like an address", () => {
    expect(problems({ ...complete(), email: "" })).toEqual(["email: Email is required"]);
    expect(problems({ ...complete(), email: "not-an-email" })).toEqual([
      "email: Enter a valid email address",
    ]);
  });
});

describe("what is sent and shown", () => {
  it("sends the status as 1 or 0 and the state as a number, and leaves it out when none is chosen", () => {
    expect(buildCustomerPayload({ ...complete(), active: false })).toMatchObject({
      status: 0,
      state_id: 7,
      mobile: "9876543210",
    });
    expect(buildCustomerPayload({ ...complete(), state_id: "" }).state_id).toBeUndefined();
  });

  it("fills the form from a customer", () => {
    const c = {
      id: 3,
      first_name: "Cam",
      last_name: "D",
      email: "c@x.com",
      gender: "female",
      dob: "1992-03-04",
      calling_code: null,
      mobile: "98",
      image_name: null,
      dir_name: null,
      image_url: null,
      status: 0,
      created_at: null,
      address: "a",
      address_1: null,
      landmark: null,
      neighborhood: null,
      city: "K",
      township: null,
      state_id: 7,
      state: "Kerala",
      country_id: 1,
      country: "India",
      zip_code: null,
    } as Customer;
    expect(valuesFromCustomer(c, 2)).toMatchObject({
      first_name: "Cam",
      active: false,
      state_id: "7",
      calling_code: "+507",
      image: null,
      address_1: "",
    });
  });
});
