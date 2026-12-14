import { describe, expect, it } from "vitest";
import type { StoreDetail } from "../types";
import {
  buildStorePayload,
  defaultHours,
  draftProblems,
  emptyStore,
  missingDocuments,
  PHONE_LIMITS,
  storeSchema,
  valuesFromDetail,
} from "./storeForm";

const india = () => ({
  ...emptyStore("12345678"),
  store_name: "Kalyan",
  identity_type: "Aadhar",
  website: "www.kalyan.in",
  ruc: "AAA-1",
  store_reg_id: "REG-77",
  email: "k@example.com",
  mobile: "9876543210",
  state_id: "1",
  address_1: "MG Road",
  address_2: "Near the temple",
  city: "Kochi",
  bank_name: "59",
  account_holder_name: "Kalyan",
  account_number: "123",
  account_type: "1",
  bank_state_id: "1",
  bank_address_1: "SBI Main",
  bank_city: "Kochi",
});
const problems = (values: object) => {
  const r = storeSchema().safeParse(values);
  return r.success ? [] : r.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`);
};

describe("store rules", () => {
  it("accepts a finished store", () => {
    expect(problems(india())).toEqual([]);
  });

  it("asks for the fields the old form marked required", () => {
    const names = problems(emptyStore("1")).map((p) => p.split(":")[0]);
    expect(names).toEqual([
      "store_name",
      "identity_type",
      "website",
      "ruc",
      "store_reg_id",
      "email",
      "mobile",
      "state_id",
      "address_1",
      "address_2",
      "city",
      "bank_name",
      "account_holder_name",
      "account_number",
      "account_type",
      "bank_state_id",
      "bank_address_1",
      "bank_city",
    ]);
    expect(names).not.toContain("latitude"); // the pin is optional
  });

  it("asks for a 10 digit phone number and a real website address", () => {
    expect(problems({ ...india(), mobile: "98765" })).toEqual([
      "mobile: Phone number must have 10 digits",
    ]);
    expect(problems({ ...india(), website: "not a site" })).toEqual([
      "website: Enter a valid website address",
    ]);
    expect(problems({ ...india(), website: "https://www.kalyan.in/shop" })).toEqual([]);
  });

  it("allows at most 10 digits, even in a draft", () => {
    expect(problems({ ...india(), mobile: "98765432101" })).toEqual([
      "mobile: Phone number must have 10 digits",
    ]);
    // a draft may be unfinished, but a number that is too long is wrong however far along the form is
    const draft = (mobile: string) =>
      draftProblems({ ...emptyStore("12345678"), mobile }).map((p) => p.message);
    expect(draft("98765")).toEqual([]);
    expect(draft("98765432101")).toEqual(["Phone number must have 10 digits"]);
    expect(PHONE_LIMITS).toEqual({ min: 10, max: 10 });
  });

  it("checks the email, the map pin and the opening hours", () => {
    expect(problems({ ...india(), email: "nope" })).toEqual(["email: Enter a valid email address"]);
    expect(problems({ ...india(), latitude: "north" })).toEqual(["latitude: Must be a number"]);
    const hours = defaultHours();
    hours[1] = { day: "Monday", status: "open", from: "18:00", to: "09:00" };
    expect(problems({ ...india(), open_hours: hours })).toEqual([
      "open_hours.1.to: Monday must close after it opens",
    ]);
    hours[1] = { day: "Monday", status: "close", from: "18:00", to: "09:00" }; // closed days are not compared
    expect(problems({ ...india(), open_hours: hours })).toEqual([]);
  });

  it("asks nothing of a draft, but what is filled in must be valid", () => {
    expect(draftProblems(emptyStore("1"))).toEqual([]);
    expect(draftProblems({ ...emptyStore("1"), email: "nope", latitude: "north" })).toEqual([
      { field: "email", message: "Enter a valid email address" },
      { field: "latitude", message: "Must be a number" },
    ]);
    const hours = defaultHours();
    hours[2] = { day: "Tuesday", status: "open", from: "20:00", to: "08:00" };
    expect(draftProblems({ ...emptyStore("1"), open_hours: hours })).toEqual([
      { field: "open_hours.2.to", message: "Tuesday must close after it opens" },
    ]);
  });

  it("asks for the one identity paper", () => {
    expect(missingDocuments(india())).toEqual(["Store Document"]);
    const withIdentity = { ...india(), documents: { identity: [{ id: 5 }] } };
    expect(missingDocuments(withIdentity as never)).toEqual([]);
  });
});

describe("what is sent", () => {
  it("leaves out empty numbers and the times of closed days, and always sends staff and pictures", () => {
    const values = {
      ...india(),
      staff_ids: [7],
      images: [{ image_name: "a.png", dir_name: "uploads", url: "http://x/a.png" }],
    };
    values.open_hours = [
      { day: "Monday", status: "open", from: "09:00", to: "18:00" },
      { day: "Sunday", status: "close", from: "10:00", to: "22:00" },
    ];
    const payload = buildStorePayload(values);
    expect(payload).toMatchObject({
      increment_id: "12345678",
      store_name: "Kalyan",
      store_reg_id: "REG-77",
      calling_code: "+91",
      state_id: 1,
      bank_state_id: 1,
      staff_id: [7],
      account_type: "1",
      image_name: [{ image_name: "a.png", dir_name: "uploads" }],
      open_hours: [
        { day: "Monday", status: "open", from: "09:00", to: "18:00" },
        { day: "Sunday", status: "close" },
      ],
    });
    expect(JSON.stringify(payload)).not.toContain("http://x/a.png"); // the address is for showing, not saving
    expect(buildStorePayload({ ...india() }, { storeId: 5 })).toMatchObject({
      store_id: 5,
      state_id: 1,
      bank_state_id: 1,
    });
    expect(payload).not.toHaveProperty("township"); // no township or neighborhood any more
  });
});

describe("an existing store in the form", () => {
  const detail = {
    id: 5,
    increment_id: "777",
    country_id: 1,
    status: 0,
    store_name: "Store5",
    ruc: "1",
    email: "s@x.com",
    website: "w",
    calling_code: "+91",
    mobile: "123",
    address: {
      state_id: 12,
      city: "Kochi",
      address_1: "Mall",
      latitude: "9.9",
      longitude: "76.2",
    },
    bank_details: {
      state_id: 12,
      bank_name: "B",
      account_number: "9",
      account_type: "SAVINGS ACCOUNT",
      city: "Kochi",
    },
    open_hours: [
      { day: "Monday", status: "open", from: "09:00", to: "17:00" },
      { day: "Sunday", status: "close", from: null, to: null },
    ],
    images: [
      { image_name: "a.png", dir_name: "d", url: "http://x/a.png" },
      { image_name: "gone.png", dir_name: "d", url: null },
    ],
    staff: [{ id: 3 }, { id: 4 }],
    documents: {
      identity: [
        { id: 1, image_name: "a.pdf", url: "u", doc_type: "Voter Id" },
        { id: 2, image_name: "b.pdf", url: "u" },
      ],
      store: [],
    },
  } as unknown as StoreDetail;

  it("fills the form from what the server holds", () => {
    const v = valuesFromDetail(detail);
    expect(v).toMatchObject({
      increment_id: "777",
      store_name: "Store5",
      state_id: "12",
      city: "Kochi",
      latitude: "9.9",
      staff_ids: [3, 4],
      bank_state_id: "12",
      account_type: "SAVINGS ACCOUNT",
      bank_city: "Kochi",
      calling_code: "+91",
      identity_type: "Voter card",
    });
    expect(v.images).toHaveLength(1); // a picture with no address cannot be shown
    expect(v.documents.identity).toHaveLength(1); // a store has one identity paper
    expect(v.open_hours).toHaveLength(7);
    expect(v.open_hours.find((h) => h.day === "Monday")).toEqual({
      day: "Monday",
      status: "open",
      from: "09:00",
      to: "17:00",
    });
    expect(v.open_hours.find((h) => h.day === "Sunday")?.status).toBe("close");
    expect(v.open_hours.find((h) => h.day === "Friday")?.status).toBe("close"); // a day the store never listed
  });

  it("starts from the default week when the store has no hours yet", () => {
    expect(valuesFromDetail({ ...detail, open_hours: [] }).open_hours).toEqual(defaultHours());
  });
});
