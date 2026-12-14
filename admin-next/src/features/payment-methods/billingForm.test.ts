import { describe, expect, it } from "vitest";
import { billingSchema, toBillingDetails, type BillingValues } from "./billingForm";

const complete = (): BillingValues => ({
  name: "Asha Rao",
  line1: "12 MG Road",
  line2: "",
  city: "Bengaluru",
  state: "Karnataka",
  country: "IN",
  postal_code: "560001",
  calling_code: "+91",
  phone: "9876543210",
});
const problems = (v: object) => {
  const r = billingSchema.safeParse(v);
  return r.success ? [] : r.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`);
};

describe("billing details", () => {
  it("accepts a complete address, with or without the apartment line", () => {
    expect(problems(complete())).toEqual([]);
    expect(problems({ ...complete(), line2: "Apt 4" })).toEqual([]);
  });

  it("asks for the name, street, city, state, country, postcode and a phone number", () => {
    expect(
      problems({
        ...complete(),
        name: "",
        line1: "",
        city: "",
        state: "",
        country: "",
        postal_code: "",
        phone: "",
      }),
    ).toEqual([
      "name: Cardholder name is required",
      "line1: Street address is required",
      "city: City is required",
      "state: State / Province / Region is required",
      "country: Country is required",
      "postal_code: Postcode, PIN or ZIP code is required",
      "phone: Phone number is required",
    ]);
    expect(problems({ ...complete(), phone: "12ab" })).toEqual([
      "phone: Please enter a valid phone number",
    ]);
  });

  it("checks the phone length for the calling code", () => {
    const bad = ["phone: Please enter a valid phone number"];
    expect(problems({ ...complete(), calling_code: "+91", phone: "854545245212424" })).toEqual(bad);
    expect(problems({ ...complete(), calling_code: "+91", phone: "5123456789" })).toEqual(bad);
    expect(problems({ ...complete(), calling_code: "+91", phone: "9876543210" })).toEqual([]);
    expect(problems({ ...complete(), calling_code: "+91", phone: "98765" })).toEqual(bad);
    expect(problems({ ...complete(), calling_code: "+49", phone: "1234567890123456" })).toEqual(
      bad,
    );
  });

  it("is sent to Stripe with the dialing code in the phone and no empty apartment line", () => {
    expect(toBillingDetails(complete())).toEqual({
      name: "Asha Rao",
      phone: "+919876543210",
      address: {
        line1: "12 MG Road",
        line2: undefined,
        city: "Bengaluru",
        state: "Karnataka",
        country: "IN",
        postal_code: "560001",
      },
    });
  });
});
