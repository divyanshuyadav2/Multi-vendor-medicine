import type { PlaceParts } from "@/shared/maps/parsePlace";
import { matchName } from "@/shared/maps/parsePlace";
import type { RefOption } from "@/shared/reference/useReference";

/** A province with the districts (and their townships) under it, as `state_by_country/list` gives it. */
export type Province = RefOption & {
  districts?: { id: number; name: string; townships: { id: number; name: string }[] }[];
};

export const districtsOf = (provinces: Province[] | undefined, provinceId: string) =>
  provinces?.find((p) => String(p.id) === provinceId)?.districts ?? [];

export const townshipsOf = (
  provinces: Province[] | undefined,
  provinceId: string,
  district: string,
) => districtsOf(provinces, provinceId).find((d) => d.name === district)?.townships ?? [];

/** The options of a select, plus the value the store already holds when the list does not know it (old data). */
export function withCurrent(names: string[], current: string): string[] {
  return current && !names.includes(current) ? [current, ...names] : names;
}

/**
 * What a pin on the map fills in on a Panama store form: the street (always, so the field follows the pin, and is cleared where the map knows no street), and the
 * province, district, township and neighborhood the lists know. A district or township the lists do not know is
 * cleared; a neighborhood the map does not give is left as the person typed it.
 */
export function panamaPinFields(
  parts: PlaceParts,
  provinces: Province[] | undefined,
): Record<string, string> {
  const fields: Record<string, string> = {};
  fields.address_1 = parts.street; // empty when the spot has no street: an old street would be wrong
  const province = matchName(provinces ?? [], parts.province);
  if (province) fields.state_id = String(province.id);
  const districts = province?.districts ?? [];
  const district = matchName(districts, parts.district) ?? matchName(districts, parts.city);
  if (province) fields.city = district?.name ?? "";
  const township = matchName(district?.townships ?? [], parts.township);
  fields.township = township?.name ?? "";
  if (parts.neighborhood) fields.neighborhood = parts.neighborhood;
  return fields;
}
