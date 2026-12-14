import { describe, expect, it } from "vitest";
import type { StoreDetail } from "../types";
import {
  buildStorePayload,
  defaultHours,
  draftProblems,
  emptyStore,
  INDIA,
  missingDocuments,
  PANAMA,
  phoneLimits,
  storeSchema,
  valuesFromDetail,
} from "./storeForm";

const india = () => ({
  ...emptyStore(INDIA, "12345678"),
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
const panama = () => ({
  ...emptyStore(PANAMA, "12345678"),
  store_name: "Tienda",
  ruc: "12-34",
  email: "t@example.com",
  website: "www.t.pa",
  mobile: "5551234",
  state_id: "49",
  city: "Panamá",
  township: "Bella Vista",
  neighborhood: "El Cangrejo",
  address_1: "Calle 50",
  address_2: "Piso 2",
  address_line_1: "Calle 50, Panamá",
  latitude: "8.98",
  longitude: "-79.5",
  bank_name: "7",
  bank_state_id: "49",
  account_holder_name: "T",
  account_number: "9",
  account_type: "5",
  bank_address_1: "Banco Main",
  bank_address_2: "Piso 1",
  bank_city: "Panamá",
  bank_township: "Bella Vista",
  bank_neighborhood: "El Cangrejo",
});
const problems = (countryId: number, values: object) => {
  const r = storeSchema(countryId).safeParse(values);
  return r.success ? [] : r.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`);
};

describe("store rules", () => {
  it("accepts a finished store of each country", () => {
    expect(problems(INDIA, india())).toEqual([]);
    expect(problems(PANAMA, panama())).toEqual([]);
  });

  it("asks each country for the fields its old form marked required", () => {
    const names = (countryId: number) =>
      problems(countryId, emptyStore(countryId, "1")).map((p) => p.split(":")[0]);
    expect(names(INDIA)).toEqual([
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
    const panamaOnly = [
      "address_line_1",
      "township",
      "neighborhood",
      "latitude",
      "bank_township",
      "bank_neighborhood",
      "bank_address_2",
    ];
    expect(names(PANAMA)).toEqual(expect.arrayContaining(panamaOnly));
    expect(names(INDIA)).not.toEqual(expect.arrayContaining(["township"]));
    expect(names(INDIA)).not.toContain("latitude"); // India's form has no map
  });

  it("asks for a longer phone number in India than in Panama, and a real website address", () => {
    expect(problems(INDIA, { ...india(), mobile: "98765" })).toEqual([
      "mobile: Phone number must have 10 digits",
    ]);
    expect(problems(PANAMA, { ...panama(), mobile: "5551234" })).toEqual([]); // 7 digits are enough in Panama
    expect(problems(PANAMA, { ...panama(), mobile: "55512" })).toEqual([
      "mobile: Phone number must have at least 7 digits",
    ]);
    expect(problems(INDIA, { ...india(), website: "not a site" })).toEqual([
      "website: Enter a valid website address",
    ]);
    expect(problems(INDIA, { ...india(), website: "https://www.kalyan.in/shop" })).toEqual([]);
  });

  it("allows at most 10 digits in India and 8 in Panama, even in a draft", () => {
    expect(problems(INDIA, { ...india(), mobile: "98765432101" })).toEqual([
      "mobile: Phone number must have 10 digits",
    ]);
    expect(problems(PANAMA, { ...panama(), mobile: "55512345" })).toEqual([]);
    expect(problems(PANAMA, { ...panama(), mobile: "555123456" })).toEqual([
      "mobile: Phone number must have at most 8 digits",
    ]);
    // a draft may be unfinished, but a number that is too long is wrong however far along the form is
    const draft = (countryId: number, mobile: string) =>
      draftProblems({ ...emptyStore(countryId, "12345678"), mobile }, countryId).map(
        (p) => p.message,
      );
    expect(draft(INDIA, "98765")).toEqual([]);
    expect(draft(INDIA, "98765432101")).toEqual(["Phone number must have 10 digits"]);
  });

  it("knows how long a phone number may be", () => {
    expect(phoneLimits(INDIA)).toEqual({ min: 10, max: 10 });
    expect(phoneLimits(PANAMA)).toEqual({ min: 7, max: 8 });
    expect(phoneLimits(999)).toEqual({ min: 10, max: 10 }); // an unknown country is treated like India
  });

  it("checks the email, the map pin and the opening hours", () => {
    expect(problems(INDIA, { ...india(), email: "nope" })).toEqual([
      "email: Enter a valid email address",
    ]);
    expect(problems(PANAMA, { ...panama(), latitude: "north" })).toEqual([
      "latitude: Must be a number",
    ]);
    const hours = defaultHours();
    hours[1] = { day: "Monday", status: "open", from: "18:00", to: "09:00" };
    expect(problems(INDIA, { ...india(), open_hours: hours })).toEqual([
      "open_hours.1.to: Monday must close after it opens",
    ]);
    hours[1] = { day: "Monday", status: "close", from: "18:00", to: "09:00" }; // closed days are not compared
    expect(problems(INDIA, { ...india(), open_hours: hours })).toEqual([]);
  });

  it("asks nothing of a draft, but what is filled in must be valid", () => {
    expect(draftProblems(emptyStore(PANAMA, "1"), PANAMA)).toEqual([]);
    expect(
      draftProblems({ ...emptyStore(PANAMA, "1"), email: "nope", latitude: "north" }, PANAMA),
    ).toEqual([
      { field: "email", message: "Enter a valid email address" },
      { field: "latitude", message: "Must be a number" },
    ]);
    const hours = defaultHours();
    hours[2] = { day: "Tuesday", status: "open", from: "20:00", to: "08:00" };
    expect(draftProblems({ ...emptyStore(INDIA, "1"), open_hours: hours }, INDIA)).toEqual([
      { field: "open_hours.2.to", message: "Tuesday must close after it opens" },
    ]);
  });

  it("asks Panama for the four papers, and India for none", () => {
    const withDoc = (kinds: string[]) => ({
      ...panama(),
      documents: Object.fromEntries(
        ["bank_or_credit", "certificate", "license", "bill", "identity"].map((k) => [
          k,
          kinds.includes(k) ? [{ id: 1 }] : [],
        ]),
      ),
    });
    expect(missingDocuments(withDoc([]) as never, PANAMA)).toHaveLength(4);
    expect(missingDocuments(withDoc(["license", "bill"]) as never, PANAMA)).toEqual([
      "Bank Account or Credit Card Statement",
      "Certificate of Public Registry",
    ]);
    expect(
      missingDocuments(
        withDoc(["bank_or_credit", "certificate", "license", "bill"]) as never,
        PANAMA,
      ),
    ).toEqual([]);
    // India needs the one identity paper instead
    expect(missingDocuments(withDoc([]) as never, INDIA)).toEqual(["Store Document"]);
    const withIdentity = {
      ...withDoc([]),
      documents: { ...withDoc([]).documents, identity: [{ id: 5 }] },
    };
    expect(missingDocuments(withIdentity as never, INDIA)).toEqual([]);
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
    expect(buildStorePayload({ ...panama() }, { storeId: 5 })).toMatchObject({
      store_id: 5,
      state_id: 49,
      bank_state_id: 49,
    });
  });
});

describe("an existing store in the form", () => {
  const detail = {
    id: 5,
    increment_id: "777",
    country_id: 2,
    status: 0,
    store_name: "Store5",
    ruc: "1",
    email: "s@x.com",
    website: "w",
    calling_code: "+507",
    mobile: "123",
    address: {
      state_id: 49,
      city: "Panamá",
      township: "Ancón",
      neighborhood: "Albrook",
      address_1: "Mall",
      latitude: "8.9",
      longitude: "-79",
    },
    bank_details: {
      state_id: 49,
      bank_name: "B",
      account_number: "9",
      account_type: "SAVINGS ACCOUNT",
      city: "Panamá",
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
      bank_account_statement_or_credit_card_statement: [{ id: 1, image_name: "b.pdf", url: "u" }],
      certificate_of_public_registry: [],
      business_license: [],
      utility_bill: [],
      store: [],
    },
  } as unknown as StoreDetail;

  it("fills the form from what the server holds", () => {
    const v = valuesFromDetail(detail, PANAMA);
    expect(v).toMatchObject({
      increment_id: "777",
      store_name: "Store5",
      state_id: "49",
      city: "Panamá",
      township: "Ancón",
      neighborhood: "Albrook",
      latitude: "8.9",
      staff_ids: [3, 4],
      bank_state_id: "49",
      account_type: "SAVINGS ACCOUNT",
      bank_city: "Panamá",
      calling_code: "+507",
    });
    expect(v.images).toHaveLength(1); // a picture with no address cannot be shown
    expect(v.documents.bank_or_credit).toHaveLength(1);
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
    expect(valuesFromDetail({ ...detail, open_hours: [] }, PANAMA).open_hours).toEqual(
      defaultHours(),
    );
  });
});
