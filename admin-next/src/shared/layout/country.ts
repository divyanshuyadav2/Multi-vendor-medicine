export interface CountryOption {
  id: number;
  name: string;
  flag: string;
}

export const COUNTRIES: readonly CountryOption[] = [
  { id: 1, name: "India", flag: "/images/flags/india.png" },
];

/** Curemedz is India-only (country_id = 1). */
export const currentCountry = (_countryId?: number | null): CountryOption => COUNTRIES[0];

export function switchableCountries(_userType?: string, _countryId?: number | null) {
  return COUNTRIES;
}
