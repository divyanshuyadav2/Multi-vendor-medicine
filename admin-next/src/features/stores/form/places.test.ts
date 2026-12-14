import { describe, expect, it } from "vitest";
import type { PlaceParts } from "@/shared/maps/parsePlace";
import { panamaPinFields, type Province } from "./places";

const provinces: Province[] = [
  {
    id: 7,
    name: "Panamá",
    districts: [{ id: 1, name: "Panamá", townships: [{ id: 1, name: "San Francisco" }] }],
  },
  { id: 8, name: "Colón", districts: [{ id: 2, name: "Colón", townships: [] }] },
];
const parts = (over: Partial<PlaceParts>): PlaceParts => ({
  street: "",
  province: "",
  district: "",
  city: "",
  township: "",
  neighborhood: "",
  postalCode: "",
  country: "Panama",
  ...over,
});

describe("what a pin on the map fills in for a Panama store", () => {
  it("sets the street and the places the lists know", () => {
    expect(
      panamaPinFields(
        parts({
          street: "Ave 3ra H Sur",
          province: "Provincia de Panamá",
          district: "Distrito de Panamá",
          township: "San Francisco",
          neighborhood: "Coco del Mar",
        }),
        provinces,
      ),
    ).toEqual({
      address_1: "Ave 3ra H Sur",
      state_id: "7",
      city: "Panamá",
      township: "San Francisco",
      neighborhood: "Coco del Mar",
    });
  });

  it("changes the street when the pin is moved to another street", () => {
    const first = panamaPinFields(
      parts({ street: "Ave 3ra H Sur", province: "Panamá" }),
      provinces,
    );
    const moved = panamaPinFields(parts({ street: "Calle 50", province: "Panamá" }), provinces);
    expect(first.address_1).toBe("Ave 3ra H Sur");
    expect(moved.address_1).toBe("Calle 50");
  });

  it("clears the street where the map knows none, instead of keeping a wrong one", () => {
    expect(panamaPinFields(parts({ province: "Colón" }), provinces).address_1).toBe("");
  });

  it("clears a district and township the lists do not know", () => {
    const fields = panamaPinFields(parts({ province: "Colón", district: "Nowhere" }), provinces);
    expect(fields.city).toBe("");
    expect(fields.township).toBe("");
  });
});
