import { describe, expect, it } from "vitest";
import { matchName, parsePlace } from "./parsePlace";

const place = [
  { long_name: "154", types: ["street_number"] },
  { long_name: "Avenida Balboa", types: ["route"] },
  { long_name: "Bella Vista", types: ["sublocality_level_1", "sublocality"] },
  { long_name: "Bella Vista", types: ["administrative_area_level_3"] },
  { long_name: "Panamá", types: ["administrative_area_level_2"] },
  { long_name: "Provincia de Panamá", types: ["administrative_area_level_1"] },
  { long_name: "Panama", types: ["country"] },
];

describe("parsePlace", () => {
  it("reads the parts of an address", () => {
    expect(parsePlace(place)).toEqual({
      street: "154 Avenida Balboa",
      province: "Provincia de Panamá",
      district: "Panamá",
      city: "",
      township: "Bella Vista",
      neighborhood: "Bella Vista",
      postalCode: "",
      country: "Panama",
    });
  });

  it("gives empty parts for a place with no address", () => {
    expect(parsePlace([])).toMatchObject({ street: "", province: "", country: "" });
    expect(parsePlace()).toMatchObject({ street: "" });
  });
});

describe("matchName", () => {
  const provinces = [
    { name: "Panamá" },
    { name: "Panamá Oeste" },
    { name: "Chiriquí" },
    { name: "Coclé" },
  ];
  it("matches ignoring accents, case and words like Province", () => {
    expect(matchName(provinces, "Provincia de Panamá")).toEqual({ name: "Panamá" });
    expect(matchName(provinces, "PANAMA OESTE Province")).toEqual({ name: "Panamá Oeste" });
    expect(matchName(provinces, "chiriqui")).toEqual({ name: "Chiriquí" });
  });
  it("accepts a spelling that differs by a letter or two, but never guesses between two", () => {
    const states = [{ name: "Kerala" }, { name: "Odisha" }, { name: "Gujarat" }, { name: "Assam" }];
    expect(matchName(states, "Keralam")).toEqual({ name: "Kerala" });
    expect(matchName(states, "Orissa")).toBeUndefined(); // too different to trust
    expect(matchName([{ name: "Panamá" }, { name: "Panamá Oeste" }], "Panama Oest")).toEqual({
      name: "Panamá Oeste",
    });
    expect(matchName([{ name: "Colón" }, { name: "Colones" }], "Colone")).toBeUndefined(); // two near matches
  });
  it("does not guess when nothing matches", () => {
    expect(matchName(provinces, "Uttar Pradesh")).toBeUndefined();
    expect(matchName(provinces, "")).toBeUndefined();
  });
});
