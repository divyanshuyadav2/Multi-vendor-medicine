/** Reference-data endpoints shared by many forms (Angular `GET_COUNTRY_API`, `GET_STATE_API`). */
export const REFERENCE_ENDPOINTS = {
  countries: "country/list",
  states: "state_by_country/list",
} as const;
