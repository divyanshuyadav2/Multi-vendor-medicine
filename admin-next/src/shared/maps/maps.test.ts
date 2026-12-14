import { describe, expect, it } from "vitest";
import { matchName, parsePlace } from "./parsePlace";

const place = [
  { long_name: "12", types: ["street_number"] },
  { long_name: "MG Road", types: ["route"] },
  { long_name: "Ernakulam", types: ["sublocality_level_1", "sublocality"] },
  { long_name: "Kochi", types: ["locality"] },
  { long_name: "Ernakulam", types: ["administrative_area_level_2"] },
  { long_name: "Kerala", types: ["administrative_area_level_1"] },
  { long_name: "682011", types: ["postal_code"] },
  { long_name: "India", types: ["country"] },
];

describe("parsePlace", () => {
  it("reads the parts of an address", () => {
    expect(parsePlace(place)).toEqual({
      street: "12 MG Road",
      province: "Kerala",
      district: "Ernakulam",
      city: "Kochi",
      postalCode: "682011",
      country: "India",
    });
  });

  it("gives empty parts for a place with no address", () => {
    expect(parsePlace([])).toMatchObject({ street: "", province: "", country: "" });
    expect(parsePlace()).toMatchObject({ street: "" });
  });
});

describe("matchName", () => {
  const states = [
    { name: "Tamil Nadu" },
    { name: "Kerala" },
    { name: "Odisha" },
    { name: "Gujarat" },
    { name: "Assam" },
    { name: "Puducherry" },
  ];
  it("matches ignoring accents, case and words like State", () => {
    expect(matchName(states, "State of Tamil Nadu")).toEqual({ name: "Tamil Nadu" });
    expect(matchName(states, "KERALA")).toEqual({ name: "Kerala" });
    expect(matchName([{ name: "Puducherry" }], "Pudúcherry")).toEqual({ name: "Puducherry" });
  });
  it("accepts a spelling that differs by a letter or two, but never guesses between two", () => {
    expect(matchName(states, "Keralam")).toEqual({ name: "Kerala" });
    expect(matchName(states, "Orissa")).toBeUndefined(); // too different to trust
    expect(matchName([{ name: "Madhya" }, { name: "Madhyas" }], "Madhya ")).toEqual({
      name: "Madhya",
    });
    expect(matchName([{ name: "Goaxyz" }, { name: "Goaxyzab" }], "Goaxyza")).toBeUndefined(); // two near matches
  });
  it("does not guess when nothing matches", () => {
    expect(matchName(states, "Uttar Pradesh")).toBeUndefined();
    expect(matchName(states, "")).toBeUndefined();
  });
});
