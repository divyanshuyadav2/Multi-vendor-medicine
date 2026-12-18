/** The parts of an address a store form uses, taken from what Google answers for a place. */
export interface PlaceParts {
  /** Street number and street. */
  street: string;
  /** State (`administrative_area_level_1`). */
  province: string;
  /** District (`administrative_area_level_2`). */
  district: string;
  /** City or town (`locality`; where Google has none, the next larger area it does name). */
  city: string;
  /** The area inside the city: neighbourhood or sublocality ("Andheri West"). */
  neighborhood: string;
  postalCode: string;
  country: string;
}

interface Component {
  long_name: string;
  types: string[];
}

/** Reads Google's address components (see `google.maps.GeocoderAddressComponent`) into the parts a form needs. */
export function parsePlace(components: readonly Component[] = []): PlaceParts {
  const name = (...types: string[]) => {
    for (const type of types) {
      const found = components.find((c) => c.types.includes(type));
      if (found) return found.long_name;
    }
    return "";
  };
  return {
    street: [name("street_number"), name("route")].filter(Boolean).join(" "),
    province: name("administrative_area_level_1"),
    district: name("administrative_area_level_2"),
    // Many Indian places have no `locality`: Google names the town as a level 3 area, or only the district.
    city: name(
      "locality",
      "postal_town",
      "administrative_area_level_3",
      "administrative_area_level_2",
    ),
    neighborhood: name(
      "sublocality_level_1",
      "sublocality",
      "neighborhood",
      "sublocality_level_2",
      "administrative_area_level_4",
    ),
    postalCode: name("postal_code"),
    country: name("country"),
  };
}

/** Other names Google (or older maps) use for a state, by their plain spelling, and the name our list has. */
const STATE_ALIASES: Record<string, string> = {
  "national capital territory delhi": "Delhi",
  "nct delhi": "Delhi",
  "new delhi": "Delhi",
  orissa: "Odisha",
  pondicherry: "Puducherry",
  uttaranchal: "Uttarakhand",
  "andaman nicobar islands": "Andaman and Nicobar Islands",
};

const plain = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\b(province|district|state|of)\b/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

/**
 * The option whose name is the same as `wanted`, ignoring accents, case and words like "State" ("Tamil Nadu" =
 * "State of Tamil Nadu"). A name that is the other one plus one or two letters also counts, because Google now
 * spells some states differently from our lists ("Keralam" and "Kerala").
 */
export function matchName<T extends { name: string }>(
  options: readonly T[],
  wanted: string,
): T | undefined {
  const spelled = plain(wanted);
  const target = plain(STATE_ALIASES[spelled] ?? wanted);
  if (!target) return undefined;
  const exact = options.find((o) => plain(o.name) === target);
  if (exact) return exact;
  const near = options.filter((o) => {
    const name = plain(o.name);
    const [short, long] = name.length <= target.length ? [name, target] : [target, name];
    return short.length >= 5 && long.length - short.length <= 2 && long.startsWith(short);
  });
  return near.length === 1 ? near[0] : undefined; // never guess between two
}
