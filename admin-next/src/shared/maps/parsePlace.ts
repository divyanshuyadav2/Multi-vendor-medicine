/** The parts of an address a store form uses, taken from what Google answers for a place. */
export interface PlaceParts {
  /** Street number and street. */
  street: string;
  /** Province or state (`administrative_area_level_1`). */
  province: string;
  /** District in Panama (`administrative_area_level_2`). */
  district: string;
  /** City or town (`locality`). */
  city: string;
  /** Township or corregimiento (`sublocality_level_2`, else `administrative_area_level_3`). */
  township: string;
  /** Neighborhood or barrio (`sublocality_level_1`, else `neighborhood`). */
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
    city: name("locality", "postal_town"),
    township: name("sublocality_level_2", "administrative_area_level_3"),
    neighborhood: name("sublocality_level_1", "neighborhood", "sublocality"),
    postalCode: name("postal_code"),
    country: name("country"),
  };
}

const plain = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\b(provincia|province|distrito|district|corregimiento|state|de|del)\b/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

/**
 * The option whose name is the same as `wanted`, ignoring accents, case and words like "Province" ("Panamá Oeste" =
 * "Panama Oeste Province"). A name that is the other one plus one or two letters also counts, because Google now
 * spells some states differently from our lists ("Keralam" and "Kerala").
 */
export function matchName<T extends { name: string }>(
  options: readonly T[],
  wanted: string,
): T | undefined {
  const target = plain(wanted);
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
